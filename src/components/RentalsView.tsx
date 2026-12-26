'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Package,
  PackageCheck,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatDateShort,
  formatMoney,
  GUARANTEE_TYPE_LABELS,
  PAYMENT_LABELS,
  RentalDTO,
} from './types';

interface RentalsViewProps {
  rentals: RentalDTO[];
  categories: string[];
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  search: string;
  onSearchChange: (val: string) => void;
  fromDate: string;
  toDate: string;
  onFromDateChange: (val: string) => void;
  onToDateChange: (val: string) => void;
  onNewRental: () => void;
  onEditRental: (rental: RentalDTO) => void;
  onPickupRental: (rental: RentalDTO) => void;
  onReturnRental: (rental: RentalDTO) => void;
  onCancelRental: (rental: RentalDTO) => void;
}

const STATUS_TABS = [
  { id: 'NOT_RETURNED', label: 'Por devolver' },
  { id: 'RESERVED', label: 'Reservados (Por retirar)' },
  { id: 'OVERDUE', label: 'Atrasados' },
  { id: 'RETURNED', label: 'Devueltos' },
  { id: 'GUARANTEE_HELD', label: 'Con garantía' },
  { id: 'ALL', label: 'Todos' },
];

export function RentalsView({
  rentals,
  categories,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  search,
  onSearchChange,
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onNewRental,
  onEditRental,
  onPickupRental,
  onReturnRental,
  onCancelRental,
}: RentalsViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const countPendingCostumes = (r: RentalDTO) => {
    if (r.items && r.items.length > 0) {
      return r.items.filter((it) => !it.returned).length;
    }
    return 1;
  };

  const activeList = rentals.filter((r) => r.status === 'ACTIVE');
  const reservedList = rentals.filter((r) => r.status === 'RESERVED');
  const overdueList = rentals.filter((r) => r.status === 'OVERDUE');

  const activeCount = activeList.reduce((sum, r) => sum + countPendingCostumes(r), 0);
  const reservedCount = reservedList.reduce((sum, r) => sum + countPendingCostumes(r), 0);
  const overdueCount = overdueList.reduce((sum, r) => sum + countPendingCostumes(r), 0);
  const guaranteeCount = rentals.filter((r) => r.guaranteeStatus === 'HELD').length;

  return (
    <div className="space-y-4">
      {/* Tarjetas rápidas del día */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white rounded-2xl p-3.5 border border-stone-200 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Trajes por devolver</p>
          <p className="text-2xl font-bold text-slate-900">{activeCount}</p>
          {activeList.length > 0 && activeCount !== activeList.length && (
            <p className="text-[11px] text-slate-400">en {activeList.length} pedidos</p>
          )}
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-sky-200 shadow-2xs">
          <p className="text-xs text-sky-700 font-medium">Trajes reservados</p>
          <p className="text-2xl font-bold text-sky-700">{reservedCount}</p>
          {reservedList.length > 0 && reservedCount !== reservedList.length && (
            <p className="text-[11px] text-sky-600/80">en {reservedList.length} pedidos</p>
          )}
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-rose-200 shadow-2xs">
          <p className="text-xs text-rose-700 font-medium">Trajes atrasados</p>
          <p className="text-2xl font-bold text-rose-700">{overdueCount}</p>
          {overdueList.length > 0 && overdueCount !== overdueList.length && (
            <p className="text-[11px] text-rose-600/80">en {overdueList.length} pedidos</p>
          )}
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-amber-200 shadow-2xs">
          <p className="text-xs text-amber-800 font-medium">Garantías</p>
          <p className="text-2xl font-bold text-amber-700">{guaranteeCount}</p>
        </div>
      </div>

      {/* Botón principal + Buscador + Categorías */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar cliente, teléfono, disfraz o código..."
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
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryFilterChange(e.target.value)}
          className="px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-medium outline-none"
        >
          <option value="ALL">Todas las categorías</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <button
          onClick={onNewRental}
          className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 text-sm shrink-0"
        >
          <Plus className="w-5 h-5" />
          Nuevo Alquiler
        </button>
      </div>

      {/* Filtro por rango de fechas */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-stone-200 rounded-2xl px-3.5 py-2.5">
        <span className="text-xs font-semibold text-slate-600">Filtrar por fecha:</span>
        <div className="flex items-center gap-1.5">
          <label className="text-xs text-slate-500">Desde</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            className="px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs bg-stone-50"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <label className="text-xs text-slate-500">Hasta</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            className="px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs bg-stone-50"
          />
        </div>
        {(fromDate || toDate) && (
          <button
            type="button"
            onClick={() => {
              onFromDateChange('');
              onToDateChange('');
            }}
            className="ml-auto text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-rose-50"
          >
            <X className="w-3.5 h-3.5" /> Quitar fechas
          </button>
        )}
      </div>

      {/* Filtros rápidos de estado */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onStatusFilterChange(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
              statusFilter === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista de Alquileres */}
      {rentals.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">No hay alquileres en este filtro</p>
          <p className="text-xs text-slate-500 mt-1">
            Cambia el filtro o presiona &quot;Nuevo Alquiler&quot; para registrar uno.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rentals.map((r) => {
            const isOverdue = r.status === 'OVERDUE';
            const isReserved = r.status === 'RESERVED';
            const isReturned = r.status === 'RETURNED';
            const isCancelled = r.status === 'CANCELLED';
            const canReturn = r.status === 'ACTIVE' || r.status === 'OVERDUE';
            const canCancel = r.status === 'ACTIVE' || r.status === 'OVERDUE' || r.status === 'RESERVED';
            const isExpanded = expandedId === r.id;

            return (
              <div
                key={r.id}
                className={`bg-white rounded-2xl border p-4 shadow-2xs transition ${
                  isOverdue
                    ? 'border-rose-300 bg-rose-50/20'
                    : isReserved
                      ? 'border-sky-300 bg-sky-50/20'
                      : isReturned
                        ? 'border-emerald-200'
                        : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : r.id)}
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-bold text-slate-500">
                        {r.contractCode}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                        {r.category}
                      </span>
                      {isReserved && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200 font-semibold flex items-center gap-1">
                          <CalendarClock className="w-3 h-3" /> Reservado (Por retirar)
                        </span>
                      )}
                      {isOverdue && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Atrasado
                        </span>
                      )}
                      {r.status === 'ACTIVE' && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-semibold">
                          Por devolver
                        </span>
                      )}
                      {isReturned && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                          Devuelto
                        </span>
                      )}
                      {isCancelled && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-semibold">
                          Anulado
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-slate-900 text-base">
                      {r.costumeName}{' '}
                      <span className="text-sm font-medium text-teal-700">
                        ({r.piecesCount} {r.piecesCount === 1 ? 'pieza' : 'piezas'})
                      </span>
                    </h3>

                    {r.items && r.items.length > 1 && (
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {r.items.map((it) => (
                          <span
                            key={it.id}
                            className={`text-[11px] px-2 py-0.5 rounded-lg font-medium border ${
                              it.returned
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 line-through opacity-75'
                                : 'bg-stone-100 text-slate-700 border-stone-200'
                            }`}
                          >
                            {it.costumeName} · {it.piecesCount} pza{it.piecesCount === 1 ? '' : 's'}
                            {it.unitPrice > 0 ? ` (${formatMoney(it.unitPrice)})` : ''}
                            {it.returned ? ' ✓ devuelto' : ''}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="text-sm text-slate-700 font-medium mt-0.5">
                      {r.customer?.fullName}{' '}
                      {r.customer?.phone && (
                        <a
                          href={`tel:${r.customer.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-teal-700 text-xs ml-1 underline"
                        >
                          <Phone className="w-3 h-3" />
                          {r.customer.phone}
                        </a>
                      )}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mt-1.5">
                      <span>
                        {isReserved ? 'Reservado:' : 'Alquila:'}{' '}
                        <strong>{formatDateShort(r.rentalDate)}</strong>
                      </span>
                      {isReserved && r.pickupDate && (
                        <span className="text-sky-700 font-semibold">
                          Retira el: <strong>{formatDateShort(r.pickupDate)}</strong>
                        </span>
                      )}
                      <span>
                        Devuelve: <strong>{formatDateShort(r.expectedReturnDate)}</strong>
                      </span>
                      <span>
                        Total: <strong>{formatMoney(r.totalCharged)}</strong> (
                        {PAYMENT_LABELS[r.paymentMethod]})
                      </span>
                      {r.totalCharged - (r.paidAmount ?? r.totalCharged) > 0.01 && (
                        <span className="text-rose-700 font-bold bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                          Pagado {formatMoney(r.paidAmount)} · Debe{' '}
                          {formatMoney(r.totalCharged - r.paidAmount)}
                        </span>
                      )}
                      {r.hasGuarantee && (
                        <span className="text-amber-700 font-semibold flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Garantía:{' '}
                          {r.guaranteeAmount > 0
                            ? formatMoney(r.guaranteeAmount)
                            : r.guaranteeDescription || GUARANTEE_TYPE_LABELS[r.guaranteeType]}{' '}
                          ({r.guaranteeStatus === 'HELD' ? 'Retenida' : r.guaranteeStatus === 'RETURNED' ? 'Devuelta' : 'Aplicada'})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                    {canCancel && (
                      <button
                        onClick={() => onEditRental(r)}
                        className="px-3 py-2 bg-stone-100 hover:bg-stone-200 text-slate-800 border border-stone-300 text-xs font-semibold rounded-xl flex items-center justify-center gap-1"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar
                      </button>
                    )}

                    {isReserved && (
                      <button
                        onClick={() => onPickupRental(r)}
                        className="px-3.5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-xl shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <PackageCheck className="w-4 h-4" />
                        Entregar
                      </button>
                    )}

                    {canReturn && (
                      <button
                        onClick={() => onReturnRental(r)}
                        className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Devolver
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                    {r.customer?.address && (
                      <p>
                        <strong>Dirección:</strong> {r.customer.address}{' '}
                        {r.customer.addressReference ? `(${r.customer.addressReference})` : ''}
                      </p>
                    )}
                    {r.piecesDetail && (
                      <p>
                        <strong>Detalle de piezas:</strong> {r.piecesDetail}
                      </p>
                    )}
                    {r.notes && (
                      <p>
                        <strong>Notas:</strong> {r.notes}
                      </p>
                    )}
                    {canCancel && (
                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => onCancelRental(r)}
                          className="text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                        >
                          <XCircle className="w-4 h-4" /> Anular alquiler
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
