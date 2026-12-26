'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  LogOut,
  Plus,
  Shirt,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { AdminLockScreen } from '@/components/AdminLockScreen';
import { CostumesView } from '@/components/CostumesView';
import { CustomersView } from '@/components/CustomersView';
import { FinanceView } from '@/components/FinanceView';
import { NewRentalModal } from '@/components/NewRentalModal';
import { PickupRentalModal } from '@/components/PickupRentalModal';
import { RentalsView } from '@/components/RentalsView';
import { ReturnRentalModal } from '@/components/ReturnRentalModal';
import {
  AuditLogDTO,
  CashCloseDTO,
  CostumeDTO,
  CustomerDTO,
  FinancialMovementDTO,
  FinancialSummaryDTO,
  RentalDTO,
} from '@/components/types';

type Tab = 'RENTALS' | 'CUSTOMERS' | 'COSTUMES' | 'FINANCE';

export default function HomePage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('RENTALS');

  const [rentals, setRentals] = useState<RentalDTO[]>([]);
  const [customers, setCustomers] = useState<CustomerDTO[]>([]);
  const [costumes, setCostumes] = useState<CostumeDTO[]>([]);
  const [categories, setCategories] = useState<string[]>([
    'Superhéroes',
    'Princesas',
    'Típicos',
    'Terror',
    'Infantil',
    'Animales',
    'General',
  ]);
  const [financeData, setFinanceData] = useState<{
    summary: FinancialSummaryDTO;
    movements: FinancialMovementDTO[];
    cashCloses: CashCloseDTO[];
    auditLogs: AuditLogDTO[];
  }>({
    summary: {
      totalRentalIncome: 0,
      totalLateAndDamageIncome: 0,
      totalForfeitedGuarantees: 0,
      totalNetStoreIncome: 0,
      totalGuaranteesHeldNow: 0,
      totalGuaranteesReturned: 0,
      totalExpenses: 0,
      cashNetBalance: 0,
      digitalNetBalance: 0,
    },
    movements: [],
    cashCloses: [],
    auditLogs: [],
  });

  const [statusFilter, setStatusFilter] = useState('NOT_RETURNED');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [rentalSearch, setRentalSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');

  const [showNewRental, setShowNewRental] = useState(false);
  const [editingRental, setEditingRental] = useState<RentalDTO | null>(null);
  const [pickingUpRental, setPickingUpRental] = useState<RentalDTO | null>(null);
  const [returningRental, setReturningRental] = useState<RentalDTO | null>(null);
  const [dbError, setDbError] = useState('');

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth');
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
    } finally {
      setAuthChecked(true);
    }
  }, []);

  const loadRentals = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (categoryFilter) params.set('category', categoryFilter);
    if (rentalSearch.trim()) params.set('search', rentalSearch.trim());
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    const res = await fetch(`/api/rentals?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setRentals(data.rentals || []);
      setDbError('');
    } else if (res.status === 500) {
      const err = await res.json();
      setDbError(err.error || 'Error al conectar con la base de datos.');
    }
  }, [statusFilter, categoryFilter, rentalSearch, fromDate, toDate]);

  const loadCustomers = useCallback(async () => {
    const params = new URLSearchParams();
    if (customerSearch.trim()) params.set('search', customerSearch.trim());
    const res = await fetch(`/api/customers?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setCustomers(data.customers || []);
    }
  }, [customerSearch]);

  const loadCostumes = useCallback(async () => {
    const res = await fetch('/api/costumes');
    if (res.ok) {
      const data = await res.json();
      setCostumes(data.costumes || []);
      if (data.categories?.length) setCategories(data.categories);
    }
  }, []);

  const loadFinance = useCallback(async () => {
    const res = await fetch('/api/finance');
    if (res.ok) {
      const data = await res.json();
      setFinanceData(data);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadRentals(), loadCustomers(), loadCostumes(), loadFinance()]);
  }, [loadRentals, loadCustomers, loadCostumes, loadFinance]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authenticated) {
      refreshAll();
    }
  }, [authenticated, refreshAll]);

  useEffect(() => {
    if (authenticated) {
      loadRentals();
    }
  }, [authenticated, statusFilter, categoryFilter, rentalSearch, fromDate, toDate, loadRentals]);

  useEffect(() => {
    if (authenticated) {
      loadCustomers();
    }
  }, [authenticated, customerSearch, loadCustomers]);

  async function handleCancelRental(rental: RentalDTO) {
    const reason = window.prompt(
      `¿Por qué deseas anular el alquiler ${rental.contractCode}?`,
      'Error de registro'
    );
    if (reason === null) return;
    const res = await fetch(`/api/rentals/${rental.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) {
      refreshAll();
    }
  }

  async function handleLogout() {
    await fetch('/api/auth', { method: 'DELETE' });
    setAuthenticated(false);
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        Cargando Disfraces Emily POS...
      </div>
    );
  }

  if (!authenticated) {
    return <AdminLockScreen onAuthenticated={() => setAuthenticated(true)} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 pb-20 sm:pb-6">
      {/* Header superior */}
      <header className="sticky top-0 z-30 bg-white border-b border-stone-200 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">Disfraces Emily</h1>
              <p className="text-[11px] text-slate-500">Control de Alquileres y Caja</p>
            </div>
          </div>

          {/* Navegación Desktop */}
          <nav className="hidden sm:flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200">
            <button
              onClick={() => setActiveTab('RENTALS')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                activeTab === 'RENTALS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <ClipboardList className="w-4 h-4" /> Alquileres
            </button>
            <button
              onClick={() => setActiveTab('CUSTOMERS')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                activeTab === 'CUSTOMERS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Users className="w-4 h-4" /> Clientes
            </button>
            <button
              onClick={() => setActiveTab('COSTUMES')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                activeTab === 'COSTUMES' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Shirt className="w-4 h-4" /> Disfraces
            </button>
            <button
              onClick={() => setActiveTab('FINANCE')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                activeTab === 'FINANCE' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Wallet className="w-4 h-4" /> Caja y Auditoría
            </button>
          </nav>

          <button
            onClick={handleLogout}
            title="Cerrar sesión"
            className="p-2 rounded-xl text-slate-500 hover:bg-stone-100"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4">
        {dbError && (
          <div className="mb-4 bg-amber-50 border border-amber-300 text-amber-900 rounded-2xl p-4 text-sm">
            <strong>Atención con la base de datos:</strong> {dbError}
          </div>
        )}

        {activeTab === 'RENTALS' && (
          <RentalsView
            rentals={rentals}
            categories={categories}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            search={rentalSearch}
            onSearchChange={setRentalSearch}
            fromDate={fromDate}
            toDate={toDate}
            onFromDateChange={setFromDate}
            onToDateChange={setToDate}
            onNewRental={() => setShowNewRental(true)}
            onEditRental={(r) => setEditingRental(r)}
            onPickupRental={(r) => setPickingUpRental(r)}
            onReturnRental={(r) => setReturningRental(r)}
            onCancelRental={handleCancelRental}
          />
        )}

        {activeTab === 'CUSTOMERS' && (
          <CustomersView
            customers={customers}
            search={customerSearch}
            onSearchChange={setCustomerSearch}
            onCreated={refreshAll}
          />
        )}

        {activeTab === 'COSTUMES' && (
          <CostumesView
            costumes={costumes}
            categories={categories}
            onCreated={refreshAll}
          />
        )}

        {activeTab === 'FINANCE' && (
          <FinanceView
            summary={financeData.summary}
            movements={financeData.movements}
            cashCloses={financeData.cashCloses}
            auditLogs={financeData.auditLogs}
            onRefresh={refreshAll}
          />
        )}
      </main>

      {/* Botón flotante rápido en móvil */}
      {activeTab === 'RENTALS' && (
        <button
          onClick={() => setShowNewRental(true)}
          className="sm:hidden fixed right-4 bottom-20 z-30 w-14 h-14 rounded-full bg-teal-700 text-white shadow-lg flex items-center justify-center active:scale-95"
          aria-label="Nuevo Alquiler"
        >
          <Plus className="w-7 h-7" />
        </button>
      )}

      {/* Barra inferior móvil */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 grid grid-cols-4 py-1.5">
        <button
          onClick={() => setActiveTab('RENTALS')}
          className={`flex flex-col items-center py-1 text-[11px] font-semibold ${
            activeTab === 'RENTALS' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          <ClipboardList className="w-5 h-5 mb-0.5" />
          Alquileres
        </button>
        <button
          onClick={() => setActiveTab('CUSTOMERS')}
          className={`flex flex-col items-center py-1 text-[11px] font-semibold ${
            activeTab === 'CUSTOMERS' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          <Users className="w-5 h-5 mb-0.5" />
          Clientes
        </button>
        <button
          onClick={() => setActiveTab('COSTUMES')}
          className={`flex flex-col items-center py-1 text-[11px] font-semibold ${
            activeTab === 'COSTUMES' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          <Shirt className="w-5 h-5 mb-0.5" />
          Disfraces
        </button>
        <button
          onClick={() => setActiveTab('FINANCE')}
          className={`flex flex-col items-center py-1 text-[11px] font-semibold ${
            activeTab === 'FINANCE' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          <Wallet className="w-5 h-5 mb-0.5" />
          Caja
        </button>
      </nav>

      {/* Modales */}
      {(showNewRental || editingRental) && (
        <NewRentalModal
          customers={customers}
          costumes={costumes}
          categories={categories}
          initialRental={editingRental}
          onClose={() => {
            setShowNewRental(false);
            setEditingRental(null);
          }}
          onCreated={() => {
            setShowNewRental(false);
            setEditingRental(null);
            refreshAll();
          }}
        />
      )}

      {pickingUpRental && (
        <PickupRentalModal
          rental={pickingUpRental}
          onClose={() => setPickingUpRental(null)}
          onPickedUp={() => {
            setPickingUpRental(null);
            refreshAll();
          }}
        />
      )}

      {returningRental && (
        <ReturnRentalModal
          rental={returningRental}
          onClose={() => setReturningRental(null)}
          onReturned={() => {
            setReturningRental(null);
            refreshAll();
          }}
        />
      )}
    </div>
  );
}
