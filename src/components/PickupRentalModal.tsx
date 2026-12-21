'use client';

import { useState } from 'react';
import { PackageCheck, X } from 'lucide-react';
import { formatDateShort, formatMoney, RentalDTO } from './types';

interface PickupRentalModalProps {
  rental: RentalDTO;
  onClose: () => void;
  onPickedUp: () => void;
}

export function PickupRentalModal({
  rental,
  onClose,
  onPickedUp,
}: PickupRentalModalProps) {
  const [hasGuarantee, setHasGuarantee] = useState(rental.hasGuarantee);
  const [guaranteeType, setGuaranteeType] = useState<'CASH' | 'TRANSFER' | 'DOCUMENT' | 'OBJECT'>(
    rental.guaranteeType !== 'NONE' ? rental.guaranteeType : 'CASH'
  );
  const [guaranteeAmount, setGuaranteeAmount] = useState(
    rental.guaranteeAmount > 0 ? String(rental.guaranteeAmount) : ''
  );
  const [guaranteeDescription, setGuaranteeDescription] = useState(
    rental.guaranteeDescription || ''
  );
  const [notes, setNotes] = useState(rental.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/rentals/${rental.id}/pickup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hasGuarantee,
          guaranteeType: hasGuarantee ? guaranteeType : 'NONE',
          guaranteeAmount: hasGuarantee ? Number(guaranteeAmount || 0) : 0,
          guaranteeDescription: hasGuarantee ? guaranteeDescription : null,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo registrar la entrega.');
        return;
      }
      onPickedUp();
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
            <h2 className="text-xl font-bold text-slate-900">Entregar Disfraz Reservado</h2>
            <p className="text-xs text-slate-500">
              {rental.contractCode} — {rental.customer?.fullName}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-stone-100">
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
                </li>
              ))}
            </ul>
          )}
          <p className="text-slate-700">
            Piezas a entregar: <strong>{rental.piecesCount}</strong> · Ya pagó:{' '}
            <strong>{formatMoney(rental.totalCharged)}</strong>
          </p>
          <p className="text-xs text-slate-600">
            Fecha de devolución: <strong>{formatDateShort(rental.expectedReturnDate)}</strong>
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl p-3">
            {error}
          </div>
        )}

        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="font-semibold text-sm text-slate-900">
                  ¿Deja garantía al retirar? (Opcional)
                </span>
                <p className="text-xs text-slate-600">
                  Actívalo si deja dinero, cédula u objeto hoy
                </p>
              </div>
              <input
                type="checkbox"
                checked={hasGuarantee}
                onChange={(e) => setHasGuarantee(e.target.checked)}
                className="w-5 h-5 accent-teal-700 rounded"
              />
            </label>

            {hasGuarantee && (
              <div className="space-y-2.5 pt-2 border-t border-amber-200/70">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tipo de garantía
                  </label>
                  <select
                    value={guaranteeType}
                    onChange={(e) =>
                      setGuaranteeType(
                        e.target.value as 'CASH' | 'TRANSFER' | 'DOCUMENT' | 'OBJECT'
                      )
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                  >
                    <option value="CASH">Dinero en efectivo</option>
                    <option value="TRANSFER">Transferencia</option>
                    <option value="DOCUMENT">Documento (Cédula/Licencia)</option>
                    <option value="OBJECT">Objeto en prenda</option>
                  </select>
                </div>

                {guaranteeType === 'CASH' || guaranteeType === 'TRANSFER' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Monto de garantía ($) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0.01}
                      placeholder="Ej. 20.00"
                      value={guaranteeAmount}
                      onChange={(e) => setGuaranteeAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Descripción de la prenda/documento *
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Cédula original"
                      value={guaranteeDescription}
                      onChange={(e) => setGuaranteeDescription(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                      required
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notas de entrega (opcional)
            </label>
            <input
              type="text"
              placeholder="Ej. Retiró el cliente en perfecto estado"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl shadow-md flex items-center justify-center gap-2"
          >
            <PackageCheck className="w-5 h-5" />
            {saving ? 'Guardando...' : 'Confirmar Entrega del Disfraz'}
          </button>
        </form>
      </div>
    </div>
  );
}
