'use client';

import { useState } from 'react';
import {
  Calculator,
  Download,
  FileText,
  MinusCircle,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  AuditLogDTO,
  CashCloseDTO,
  FinancialMovementDTO,
  FinancialSummaryDTO,
  formatDateTime,
  formatMoney,
  MOVEMENT_LABELS,
  PAYMENT_LABELS,
} from './types';

interface FinanceViewProps {
  summary: FinancialSummaryDTO;
  movements: FinancialMovementDTO[];
  cashCloses: CashCloseDTO[];
  auditLogs: AuditLogDTO[];
  onRefresh: () => void;
}

export function FinanceView({
  summary,
  movements,
  cashCloses,
  auditLogs,
  onRefresh,
}: FinanceViewProps) {
  const [subTab, setSubTab] = useState<'MOVEMENTS' | 'CLOSES' | 'AUDIT'>('MOVEMENTS');
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseConcept, setExpenseConcept] = useState('');
  const [expenseMethod, setExpenseMethod] = useState<'CASH' | 'TRANSFER'>('CASH');

  const [showCloseForm, setShowCloseForm] = useState(false);
  const [openingBalance, setOpeningBalance] = useState('0');
  const [countedCash, setCountedCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'EXPENSE',
          amount: Number(expenseAmount),
          concept: expenseConcept,
          paymentMethod: expenseMethod,
        }),
      });
      if (res.ok) {
        setExpenseAmount('');
        setExpenseConcept('');
        setShowExpenseForm(false);
        onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCashClose(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CASH_CLOSE',
          openingBalance: Number(openingBalance || 0),
          countedCashBalance: Number(countedCash || 0),
          notes: closeNotes,
        }),
      });
      if (res.ok) {
        setCountedCash('');
        setCloseNotes('');
        setShowCloseForm(false);
        onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  function handleExportCSV() {
    const header = 'Fecha,Tipo,Concepto,Metodo,Monto,Anulado\n';
    const rows = movements
      .map(
        (m) =>
          `"${new Date(m.createdAt).toLocaleString('es-EC')}","${
            MOVEMENT_LABELS[m.type] || m.type
          }","${m.concept.replace(/"/g, '""')}","${
            PAYMENT_LABELS[m.paymentMethod] || m.paymentMethod
          }",${m.amount.toFixed(2)},${m.isReversed ? 'SI' : 'NO'}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auditoria-emily-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      {/* Resumen financiero claro */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-2xs">
          <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold">
            <TrendingUp className="w-4 h-4" />
            Ganancia Neta Tienda
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {formatMoney(summary.totalNetStoreIncome)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Alquileres + moras - gastos
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-amber-200 shadow-2xs">
          <div className="flex items-center gap-2 text-amber-700 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Garantías en Custodia
          </div>
          <p className="text-2xl font-bold text-amber-700 mt-1">
            {formatMoney(summary.totalGuaranteesHeldNow)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Dinero que se debe devolver
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-2xs">
          <p className="text-xs text-slate-500 font-semibold">Saldo en Efectivo</p>
          <p className="text-2xl font-bold text-teal-700 mt-1">
            {formatMoney(summary.cashNetBalance)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Transferencias: {formatMoney(summary.digitalNetBalance)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-rose-200 shadow-2xs">
          <p className="text-xs text-rose-600 font-semibold">Gastos Registrados</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">
            {formatMoney(summary.totalExpenses)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Moras/daños: {formatMoney(summary.totalLateAndDamageIncome)}
          </p>
        </div>
      </div>

      {/* Acciones financieras */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setShowExpenseForm(!showExpenseForm)}
          className="px-4 py-2.5 bg-white border border-rose-300 text-rose-700 font-semibold rounded-xl text-xs flex items-center gap-1.5"
        >
          <MinusCircle className="w-4 h-4" />
          Registrar Gasto
        </button>
        <button
          onClick={() => setShowCloseForm(!showCloseForm)}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs flex items-center gap-1.5"
        >
          <Calculator className="w-4 h-4" />
          Hacer Cierre de Caja
        </button>
        <button
          onClick={handleExportCSV}
          className="ml-auto px-4 py-2.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl text-xs flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          Exportar Excel (CSV)
        </button>
      </div>

      {showExpenseForm && (
        <form
          onSubmit={handleAddExpense}
          className="bg-white rounded-2xl border border-rose-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Motivo del gasto *
            </label>
            <input
              type="text"
              placeholder="Ej. Lavandería, fundas, arreglo"
              value={expenseConcept}
              onChange={(e) => setExpenseConcept(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Monto del gasto ($) *
            </label>
            <input
              type="number"
              step="0.01"
              min={0.01}
              placeholder="0.00"
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm"
              required
            />
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Método
              </label>
              <select
                value={expenseMethod}
                onChange={(e) => setExpenseMethod(e.target.value as 'CASH' | 'TRANSFER')}
                className="w-full px-3 py-2.5 border border-stone-300 rounded-xl text-sm"
              >
                <option value="CASH">Efectivo</option>
                <option value="TRANSFER">Transferencia</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 bg-rose-600 text-white font-semibold rounded-xl text-sm"
            >
              Guardar
            </button>
          </div>
        </form>
      )}

      {showCloseForm && (
        <form
          onSubmit={handleCashClose}
          className="bg-white rounded-2xl border border-stone-300 p-4 space-y-3"
        >
          <h3 className="font-bold text-slate-900 text-sm">
            Arqueo / Cierre de Caja de Hoy
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Efectivo inicial en caja ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={openingBalance}
                onChange={(e) => setOpeningBalance(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Efectivo contado físico ($) *
              </label>
              <input
                type="number"
                step="0.01"
                value={countedCash}
                onChange={(e) => setCountedCash(e.target.value)}
                placeholder="Cuánto dinero hay en caja"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Notas (opcional)</label>
              <input
                type="text"
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-sm"
            >
              Confirmar Cierre de Caja
            </button>
          </div>
        </form>
      )}

      {/* Subtabs de Auditoría */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setSubTab('MOVEMENTS')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
            subTab === 'MOVEMENTS'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Libro de Movimientos ({movements.length})
        </button>
        <button
          onClick={() => setSubTab('CLOSES')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
            subTab === 'CLOSES'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Cierres de Caja ({cashCloses.length})
        </button>
        <button
          onClick={() => setSubTab('AUDIT')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
            subTab === 'AUDIT'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Bitácora de Auditoría ({auditLogs.length})
        </button>
      </div>

      {subTab === 'MOVEMENTS' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {movements.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              Aún no hay movimientos financieros.
            </p>
          ) : (
            movements.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 flex items-center justify-between gap-3 ${
                  m.isReversed ? 'opacity-50 line-through' : ''
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-slate-800">{m.concept}</p>
                  <p className="text-xs text-slate-500">
                    {MOVEMENT_LABELS[m.type] || m.type} ·{' '}
                    {PAYMENT_LABELS[m.paymentMethod] || m.paymentMethod} ·{' '}
                    {formatDateTime(m.createdAt)}
                  </p>
                </div>
                <span
                  className={`font-bold text-sm shrink-0 ${
                    m.type === 'EXPENSE' || m.type === 'GUARANTEE_RETURNED'
                      ? 'text-rose-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {m.type === 'EXPENSE' || m.type === 'GUARANTEE_RETURNED' ? '-' : '+'}
                  {formatMoney(m.amount)}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'CLOSES' && (
        <div className="space-y-2.5">
          {cashCloses.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between gap-3"
            >
              <div>
                <p className="font-bold text-slate-900 text-sm">
                  Cierre: {formatDateTime(c.closeDate)}
                </p>
                <p className="text-xs text-slate-500">
                  Esperado: {formatMoney(c.expectedCashBalance)} · Contado:{' '}
                  {formatMoney(c.countedCashBalance)}
                </p>
                {c.notes && <p className="text-xs text-slate-500 italic">{c.notes}</p>}
              </div>
              <div className="text-right">
                <span
                  className={`text-sm font-bold ${
                    c.difference === 0
                      ? 'text-emerald-600'
                      : c.difference > 0
                        ? 'text-indigo-600'
                        : 'text-rose-600'
                  }`}
                >
                  Dif: {formatMoney(c.difference)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'AUDIT' && (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {auditLogs.map((log) => (
            <div key={log.id} className="p-3.5 flex items-start gap-3">
              <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-slate-800">{log.summary}</p>
                <p className="text-xs text-slate-400">{formatDateTime(log.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
