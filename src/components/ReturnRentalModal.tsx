'use client';

import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { formatMoney, GUARANTEE_TYPE_LABELS, RentalDTO } from './types';

interface ReturnRentalModalProps {
  rental: RentalDTO;
  onClose: () => void;
  onReturned: () => void;
}

export function ReturnRentalModal({
  rental,
  onClose,
  onReturned,
}: ReturnRentalModalProps) {
  const items = rental.items ?? [];
  const pendingItems = items.filter((it) => !it.returned);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(
    pendingItems.map((it) => it.id)
  );

  const pendingBalance = Math.max(
    0,
    rental.totalCharged - (rental.paidAmount ?? rental.totalCharged)
  );
  const [additionalPayment, setAdditionalPayment] = useState(
    pendingBalance > 0 ? pendingBalance.toFixed(2) : '0'
  );
  const [lateFee, setLateFee] = useState('0');
  const [damageFee, setDamageFee] = useState('0');
  const [feePaymentMethod, setFeePaymentMethod] = useState<'CASH' | 'TRANSFER'>('CASH');
  const [guaranteeResolution, setGuaranteeResolution] = useState<'RETURNED' | 'FORFEITED'>('RETURNED');
  const [notes, setNotes] = useState(rental.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const isMultiItem = items.length > 1;
  const allPendingSelected =
    pendingItems.length === 0 || selectedItemIds.length === pendingItems.length;
  const remainingCount = Math.max(0, pendingItems.length - selectedItemIds.length);

  function toggleItem(id: string) {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleSelectAll() {
    if (allPendingSelected) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(pendingItems.map((it) => it.id));
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (pendingItems.length > 0 && selectedItemIds.length === 0) {
      setError('Selecciona al menos un disfraz que está devolviendo.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/rentals/${rental.id}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          returnedItemIds: pendingItems.length > 0 ? selectedItemIds : undefined,
          additionalPayment: Number(additionalPayment || 0),
          lateFee: Number(lateFee || 0),
          damageFee: Number(damageFee || 0),
          feePaymentMethod,
          guaranteeResolution:
            rental.hasGuarantee && allPendingSelected ? guaranteeResolution : 'NOT_APPLICABLE',
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Error al registrar la devolución.');
        return;
      }
      onReturned();
    } catch {
      setError('Error de conexión.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Registrar Devolución</h2>
            <p className="text-xs text-slate-500">
              {rental.contractCode} — {rental.customer?.fullName}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="bg-stone-100 border border-stone-200 rounded-2xl p-3.5 text-sm space-y-1.5">
          <p className="font-bold text-slate-900">{rental.costumeName}</p>
          {rental.items && rental.items.length > 1 && (
            <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
              {rental.items.map((it) => (
                <li key={it.id}>
                  <strong>{it.costumeName}</strong> — {it.piecesCount}{' '}
                  {it.piecesCount === 1 ? 'pieza' : 'piezas'}
                  {it.piecesDetail ? ` (${it.piecesDetail})` : ''}
                </li>
              ))}
            </ul>
          )}
          <p className="text-slate-700">
            Total a entregar: <strong>{rental.piecesCount} piezas</strong>
            {(!rental.items || rental.items.length <= 1) && rental.piecesDetail
              ? ` (${rental.piecesDetail})`
              : ''}
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl p-3">
            {error}
          </div>
        )}

        <form onSubmit={handleConfirm} className="space-y-4">
          {isMultiItem && (
            <div className="bg-stone-50 border border-stone-200 rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  ¿Cuáles disfraces entrega hoy?
                </span>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  {allPendingSelected ? 'Deseleccionar todos' : 'Seleccionar todos'}
                </button>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {items.map((it) => {
                  const checked = it.returned || selectedItemIds.includes(it.id);
                  return (
                    <label
                      key={it.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                        it.returned
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 opacity-75 cursor-default'
                          : checked
                            ? 'bg-white border-teal-600 text-slate-900 font-semibold'
                            : 'bg-white border-stone-200 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={it.returned}
                          onChange={() => !it.returned && toggleItem(it.id)}
                          className="w-4 h-4 accent-teal-700 rounded"
                        />
                        <span>
                          {it.costumeName} ({it.piecesCount} pza{it.piecesCount === 1 ? '' : 's'})
                        </span>
                      </div>
                      {it.returned && (
                        <span className="text-[11px] font-semibold text-emerald-700">
                          Ya devuelto ✓
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
              {remainingCount > 0 && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  Quedará{remainingCount === 1 ? '' : 'n'} <strong>{remainingCount}</strong>{' '}
                  {remainingCount === 1 ? 'disfraz' : 'disfraces'} pendiente{remainingCount === 1 ? '' : 's'} por devolver.
                </p>
              )}
            </div>
          )}

          {pendingBalance > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 space-y-2">
              <p className="text-sm font-bold text-rose-900">
                Saldo pendiente del alquiler: {formatMoney(pendingBalance)}
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ¿Cuánto paga del saldo pendiente? ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={pendingBalance}
                  value={additionalPayment}
                  onChange={(e) => setAdditionalPayment(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 rounded-xl text-sm font-bold"
                />
              </div>
            </div>
          )}

          {rental.hasGuarantee && allPendingSelected && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2">
              <p className="text-sm font-bold text-amber-950">
                Garantía dejada: {GUARANTEE_TYPE_LABELS[rental.guaranteeType]}{' '}
                {rental.guaranteeAmount > 0
                  ? formatMoney(rental.guaranteeAmount)
                  : rental.guaranteeDescription}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGuaranteeResolution('RETURNED')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border ${
                    guaranteeResolution === 'RETURNED'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Devolver al cliente
                </button>
                <button
                  type="button"
                  onClick={() => setGuaranteeResolution('FORFEITED')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border ${
                    guaranteeResolution === 'FORFEITED'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Retener por daño/mora
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mora por atraso ($)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={lateFee}
                onChange={(e) => setLateFee(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Cobro daño/pieza ($)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={damageFee}
                onChange={(e) => setDamageFee(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          {(Number(additionalPayment) > 0 || Number(lateFee) > 0 || Number(damageFee) > 0) && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Método de pago
              </label>
              <select
                value={feePaymentMethod}
                onChange={(e) => setFeePaymentMethod(e.target.value as 'CASH' | 'TRANSFER')}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm"
              >
                <option value="CASH">Efectivo</option>
                <option value="TRANSFER">Transferencia</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Observaciones de devolución (opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. Entregó todo completo"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-md flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" />
            {saving
              ? 'Guardando...'
              : allPendingSelected
                ? 'Confirmar Devolución'
                : `Devolver seleccionados (faltan ${remainingCount})`}
          </button>
        </form>
      </div>
    </div>
  );
}
