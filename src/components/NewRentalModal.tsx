'use client';

import { useState } from 'react';
import { Camera, Plus, Sparkles, Trash2, UserPlus, X } from 'lucide-react';
import { CostumeDTO, CustomerDTO, RentalDTO } from './types';

interface DraftItem {
  costumeId: string;
  costumeSearch: string;
  costumeName: string;
  category: string;
  piecesCount: string;
  piecesDetail: string;
  unitPrice: string;
}

interface NewRentalModalProps {
  customers: CustomerDTO[];
  costumes: CostumeDTO[];
  categories: string[];
  initialRental?: RentalDTO | null;
  onClose: () => void;
  onCreated: () => void;
}

export function NewRentalModal({
  customers,
  costumes,
  categories,
  initialRental,
  onClose,
  onCreated,
}: NewRentalModalProps) {
  const isEditing = Boolean(initialRental);
  const [showAI, setShowAI] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiImageBase64, setAiImageBase64] = useState<string | null>(null);
  const [aiImageMime, setAiImageMime] = useState<string>('image/jpeg');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState('');

  const [isNewCustomer, setIsNewCustomer] = useState(!initialRental && customers.length === 0);
  const [customerId, setCustomerId] = useState(
    initialRental?.customerId || customers[0]?.id || ''
  );
  const [customerSearch, setCustomerSearch] = useState('');
  const [newCustomer, setNewCustomer] = useState({
    fullName: '',
    phone: '',
    documentId: '',
    address: '',
    addressReference: '',
  });

  const defaultCategory = categories[0] || 'General';
  const [items, setItems] = useState<DraftItem[]>(() => {
    if (initialRental?.items && initialRental.items.length > 0) {
      return initialRental.items.map((it) => ({
        costumeId: it.costumeId || '',
        costumeSearch: '',
        costumeName: it.costumeName,
        category: it.category || defaultCategory,
        piecesCount: String(it.piecesCount),
        piecesDetail: it.piecesDetail || '',
        unitPrice: it.unitPrice > 0 ? String(it.unitPrice) : '',
      }));
    }
    if (initialRental) {
      return [
        {
          costumeId: initialRental.costumeId || '',
          costumeSearch: '',
          costumeName: initialRental.costumeName,
          category: initialRental.category || defaultCategory,
          piecesCount: String(initialRental.piecesCount),
          piecesDetail: initialRental.piecesDetail || '',
          unitPrice: initialRental.rentalPrice > 0 ? String(initialRental.rentalPrice) : '',
        },
      ];
    }
    return [
      {
        costumeId: '',
        costumeSearch: '',
        costumeName: '',
        category: defaultCategory,
        piecesCount: '1',
        piecesDetail: '',
        unitPrice: '',
      },
    ];
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [isReservation, setIsReservation] = useState(
    initialRental ? initialRental.status === 'RESERVED' : false
  );
  const [pickupDate, setPickupDate] = useState(
    initialRental?.pickupDate
      ? new Date(initialRental.pickupDate).toISOString().slice(0, 10)
      : tomorrow.toISOString().slice(0, 10)
  );
  const [expectedReturnDate, setExpectedReturnDate] = useState(
    initialRental
      ? new Date(initialRental.expectedReturnDate).toISOString().slice(0, 10)
      : tomorrow.toISOString().slice(0, 10)
  );

  const [rentalPrice, setRentalPrice] = useState(
    initialRental ? String(initialRental.rentalPrice) : ''
  );
  const [discount, setDiscount] = useState(
    initialRental ? String(initialRental.discount) : '0'
  );
  const [isPartialPayment, setIsPartialPayment] = useState(
    initialRental ? initialRental.paidAmount < initialRental.totalCharged : false
  );
  const [paidAmount, setPaidAmount] = useState(
    initialRental ? String(initialRental.paidAmount) : ''
  );
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'TRANSFER' | 'CARD' | 'OTHER'>(
    initialRental?.paymentMethod || 'CASH'
  );

  const [hasGuarantee, setHasGuarantee] = useState(initialRental?.hasGuarantee || false);
  const [guaranteeType, setGuaranteeType] = useState<
    'CASH' | 'CEDULA' | 'PAPELETA' | 'PASAPORTE' | 'OBJECT'
  >(
    initialRental?.guaranteeType === 'CASH' ||
      initialRental?.guaranteeType === 'CEDULA' ||
      initialRental?.guaranteeType === 'PAPELETA' ||
      initialRental?.guaranteeType === 'PASAPORTE' ||
      initialRental?.guaranteeType === 'OBJECT'
      ? initialRental.guaranteeType
      : 'CEDULA'
  );
  const [guaranteeAmount, setGuaranteeAmount] = useState(
    initialRental && initialRental.guaranteeAmount > 0
      ? String(initialRental.guaranteeAmount)
      : ''
  );
  const [guaranteeDescription, setGuaranteeDescription] = useState(
    initialRental?.guaranteeDescription || ''
  );
  const [notes, setNotes] = useState(initialRental?.notes || '');
  const [showExtraCustomer, setShowExtraCustomer] = useState(false);
  const [showExtraCostume, setShowExtraCostume] = useState(false);
  const [showExtraPayment, setShowExtraPayment] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filteredCustomers = customers.filter((c) => {
    const q = customerSearch.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.documentId && c.documentId.includes(q))
    );
  });

  function updateItem(index: number, patch: Partial<DraftItem>) {
    setItems((prev) => {
      const next = prev.map((it, idx) => (idx === index ? { ...it, ...patch } : it));
      if (patch.unitPrice !== undefined) {
        const sum = next.reduce((acc, it) => acc + Number(it.unitPrice || 0), 0);
        setRentalPrice(sum > 0 ? String(Math.round(sum * 100) / 100) : '');
      }
      return next;
    });
  }

  function handleSelectCostume(index: number, id: string) {
    const found = costumes.find((c) => c.id === id);
    if (!found) {
      updateItem(index, { costumeId: '' });
      return;
    }
    updateItem(index, {
      costumeId: id,
      costumeName: found.name,
      category: found.category,
      piecesCount: String(found.standardPieces),
      piecesDetail: found.piecesDescription || '',
      unitPrice: found.suggestedPrice > 0 ? String(found.suggestedPrice) : '',
    });
  }

  function addItem() {
    setItems((prev) => [
      ...prev,
      {
        costumeId: '',
        costumeSearch: '',
        costumeName: '',
        category: defaultCategory,
        piecesCount: '1',
        piecesDetail: '',
        unitPrice: '',
      },
    ]);
  }

  function removeItem(index: number) {
    setItems((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      const sum = next.reduce((acc, it) => acc + Number(it.unitPrice || 0), 0);
      if (sum > 0) setRentalPrice(String(Math.round(sum * 100) / 100));
      return next;
    });
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiImageMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAiImageBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleRunAI() {
    setAiLoading(true);
    setAiMessage('');
    setError('');
    try {
      const res = await fetch('/api/rentals/parse-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: aiText,
          imageBase64: aiImageBase64,
          mimeType: aiImageMime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo procesar con IA.');
        return;
      }
      const d = data.draft;
      if (d.customerName || d.phone || d.address) {
        const matched = customers.find(
          (c) =>
            (d.phone && c.phone.includes(d.phone.replace(/\D/g, '').slice(-7))) ||
            (d.customerName && c.fullName.toLowerCase().includes(d.customerName.toLowerCase()))
        );
        if (matched) {
          setIsNewCustomer(false);
          setCustomerId(matched.id);
        } else {
          setIsNewCustomer(true);
          setNewCustomer((prev) => ({
            ...prev,
            fullName: d.customerName || prev.fullName,
            phone: d.phone || prev.phone,
            documentId: d.documentId || prev.documentId,
            address: d.address || prev.address,
          }));
        }
      }
      if (Array.isArray(d.items) && d.items.length > 0) {
        const parsedItems: DraftItem[] = d.items.map(
          (it: {
            costumeName?: string;
            category?: string;
            piecesCount?: number;
            piecesDetail?: string;
            unitPrice?: number;
          }) => ({
            costumeId: '',
            costumeSearch: '',
            costumeName: it.costumeName || '',
            category: it.category || defaultCategory,
            piecesCount: String(it.piecesCount || 1),
            piecesDetail: it.piecesDetail || '',
            unitPrice: it.unitPrice != null ? String(it.unitPrice) : '',
          })
        );
        setItems(parsedItems);
        const sum = parsedItems.reduce((acc, it) => acc + Number(it.unitPrice || 0), 0);
        if (sum > 0) {
          setRentalPrice(String(Math.round(sum * 100) / 100));
        } else if (d.rentalPrice != null) {
          setRentalPrice(String(d.rentalPrice));
        }
      } else if (d.costumeName) {
        setItems([
          {
            costumeId: '',
            costumeSearch: '',
            costumeName: d.costumeName,
            category: d.category || defaultCategory,
            piecesCount: String(d.piecesCount || 1),
            piecesDetail: d.piecesDetail || '',
            unitPrice: d.rentalPrice != null ? String(d.rentalPrice) : '',
          },
        ]);
        if (d.rentalPrice != null) setRentalPrice(String(d.rentalPrice));
      } else if (d.rentalPrice != null) {
        setRentalPrice(String(d.rentalPrice));
      }
      if (d.paymentMethod) setPaymentMethod(d.paymentMethod);
      if (d.expectedReturnDate) setExpectedReturnDate(d.expectedReturnDate);
      if (d.hasGuarantee) {
        setHasGuarantee(true);
        if (
          d.guaranteeType === 'CASH' ||
          d.guaranteeType === 'CEDULA' ||
          d.guaranteeType === 'PAPELETA' ||
          d.guaranteeType === 'PASAPORTE'
        ) {
          setGuaranteeType(d.guaranteeType);
        }
        if (d.guaranteeAmount != null) setGuaranteeAmount(String(d.guaranteeAmount));
        if (d.guaranteeDescription) setGuaranteeDescription(d.guaranteeDescription);
      }
      if (d.notes) setNotes(d.notes);

      setAiMessage(
        d.confidenceNote || '¡Listo! Revisa los datos rellenados abajo y presiona Guardar.'
      );
      setShowAI(false);
    } catch {
      setError('Error al conectar con el lector inteligente.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const computedNet = Math.max(0, Number(rentalPrice || 0) - Number(discount || 0));
      const payload = {
        customerId: isNewCustomer ? undefined : customerId,
        quickCustomer: isNewCustomer ? newCustomer : undefined,
        items: items.map((it) => ({
          costumeId: it.costumeId || null,
          costumeName: it.costumeName,
          category: it.category,
          piecesCount: Number(it.piecesCount || 1),
          piecesDetail: it.piecesDetail,
          unitPrice: Number(it.unitPrice || 0),
        })),
        isReservation,
        pickupDate: isReservation ? pickupDate : null,
        expectedReturnDate,
        rentalPrice: Number(rentalPrice || 0),
        discount: Number(discount || 0),
        paidAmount: isPartialPayment ? Number(paidAmount || 0) : computedNet,
        paymentMethod,
        hasGuarantee,
        guaranteeType: hasGuarantee ? guaranteeType : 'NONE',
        guaranteeAmount: hasGuarantee ? Number(guaranteeAmount || 0) : 0,
        guaranteeDescription: hasGuarantee ? guaranteeDescription : null,
        notes,
      };

      const url = isEditing && initialRental ? `/api/rentals/${initialRental.id}` : '/api/rentals';
      const method = isEditing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo guardar el alquiler.');
        return;
      }
      onCreated();
    } catch {
      setError('Error de conexión al guardar.');
    } finally {
      setSaving(false);
    }
  }

  const netTotal = Math.max(0, Number(rentalPrice || 0) - Number(discount || 0));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {isEditing ? `Editar Pedido ${initialRental?.contractCode}` : 'Nuevo Alquiler'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing ? 'Corrige los datos del pedido' : 'Completa los datos o usa la IA'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Botón IA WhatsApp / Foto */}
          <div className="bg-stone-100 border border-stone-200 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-teal-700 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Leer chat de WhatsApp o Foto
                  </p>
                  <p className="text-xs text-slate-600">
                    Pega un mensaje o sube foto de lo anotado para llenar todo solo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAI(!showAI)}
                className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl shadow-xs hover:bg-slate-800 shrink-0"
              >
                {showAI ? 'Ocultar' : 'Usar IA'}
              </button>
            </div>

            {showAI && (
              <div className="mt-4 space-y-3 pt-3 border-t border-stone-200">
                <textarea
                  rows={3}
                  value={aiText}
                  onChange={(e) => setAiText(e.target.value)}
                  placeholder="Pega aquí el chat de WhatsApp (ej. Hola soy María Pérez, cel 099..., dirección..., quiero el disfraz de Spiderman 4 piezas a $15...)"
                  className="w-full rounded-xl border border-stone-300 bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-teal-600"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 px-4 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-medium text-slate-700 cursor-pointer hover:bg-stone-50">
                    <Camera className="w-4 h-4" />
                    <span>{aiImageBase64 ? 'Foto cargada ✓' : 'Subir foto / captura'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={handleRunAI}
                    className="ml-auto px-5 py-2.5 bg-teal-700 text-white text-sm font-semibold rounded-xl hover:bg-teal-800 disabled:opacity-50"
                  >
                    {aiLoading ? 'Leyendo datos...' : 'Extraer datos con IA'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {aiMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl p-3">
              {aiMessage}
            </div>
          )}

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* 1. Cliente */}
            <section className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-800 text-base">1. Datos del Cliente</h3>
                <button
                  type="button"
                  onClick={() => setIsNewCustomer(!isNewCustomer)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg"
                >
                  <UserPlus className="w-4 h-4" />
                  {isNewCustomer ? 'Elegir existente' : 'Cliente nuevo'}
                </button>
              </div>

              {!isNewCustomer ? (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Buscar cliente guardado
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        placeholder="Escribe nombre o teléfono..."
                        className="w-full px-3.5 pr-9 py-2.5 bg-white border border-stone-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-600"
                      />
                      {customerSearch && (
                        <button
                          type="button"
                          onClick={() => setCustomerSearch('')}
                          aria-label="Limpiar búsqueda"
                          className="absolute right-2.5 top-2.5 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-stone-100"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Cliente seleccionado *
                    </label>
                    <select
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                      className="w-full px-3.5 py-3 bg-white border border-stone-300 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-teal-600"
                      required
                    >
                      <option value="">-- Selecciona un cliente --</option>
                      {filteredCustomers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.fullName} — {c.phone} ({c.address})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nombre completo *
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. María López"
                        value={newCustomer.fullName}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, fullName: e.target.value })
                        }
                        className="w-full px-3.5 py-3 bg-white border border-stone-300 rounded-xl text-sm"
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
                        value={newCustomer.phone}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, phone: e.target.value })
                        }
                        className="w-full px-3.5 py-3 bg-white border border-stone-300 rounded-xl text-sm"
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
                        value={newCustomer.address}
                        onChange={(e) =>
                          setNewCustomer({ ...newCustomer, address: e.target.value })
                        }
                        className="w-full px-3.5 py-3 bg-white border border-stone-300 rounded-xl text-sm"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowExtraCustomer(!showExtraCustomer)}
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    {showExtraCustomer
                      ? '− Ocultar cédula / referencia'
                      : '+ Agregar cédula o referencia (opcional)'}
                  </button>
                  {showExtraCustomer && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Cédula / DNI (opcional)
                        </label>
                        <input
                          type="text"
                          placeholder="Ej. 1801234567"
                          value={newCustomer.documentId}
                          onChange={(e) =>
                            setNewCustomer({ ...newCustomer, documentId: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Referencia de casa (opcional)
                        </label>
                        <input
                          type="text"
                          placeholder="Ej. Casa blanca frente al parque"
                          value={newCustomer.addressReference}
                          onChange={(e) =>
                            setNewCustomer({ ...newCustomer, addressReference: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* 2. Disfraces y Piezas */}
            <section className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-800 text-base">
                  2. Disfraces y Piezas ({items.length})
                </h3>
                <span className="text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
                  Total:{' '}
                  {items.reduce((acc, it) => acc + Math.max(1, Number(it.piecesCount || 1)), 0)}{' '}
                  piezas
                </span>
              </div>

              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                        Disfraz #{idx + 1}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Quitar
                        </button>
                      )}
                    </div>

                    {costumes.length > 0 && (
                      <div className="space-y-1.5 bg-stone-50 p-2.5 rounded-xl border border-stone-200">
                        <div className="relative">
                          <input
                            type="text"
                            value={item.costumeSearch}
                            onChange={(e) => updateItem(idx, { costumeSearch: e.target.value })}
                            placeholder="Buscar disfraz guardado por nombre o categoría..."
                            className="w-full px-3 pr-8 py-2 bg-white border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-teal-600"
                          />
                          {item.costumeSearch && (
                            <button
                              type="button"
                              onClick={() => updateItem(idx, { costumeSearch: '' })}
                              aria-label="Limpiar búsqueda"
                              className="absolute right-2 top-1.5 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-stone-100"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <select
                          value={item.costumeId}
                          onChange={(e) => handleSelectCostume(idx, e.target.value)}
                          className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-teal-600"
                        >
                          <option value="">-- Elegir disfraz guardado (o escribir abajo) --</option>
                          {costumes
                            .filter((c) => {
                              const q = item.costumeSearch.toLowerCase();
                              return (
                                !q ||
                                c.name.toLowerCase().includes(q) ||
                                c.category.toLowerCase().includes(q) ||
                                c.code.toLowerCase().includes(q)
                              );
                            })
                            .map((c) => (
                              <option key={c.id} value={c.id} disabled={c.stockAvailable < 1}>
                                {c.name} ({c.category} · Talla {c.size}) — {c.standardPieces} pzas — ${c.suggestedPrice.toFixed(2)} — Disp: {c.stockAvailable}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nombre del disfraz *
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. Spiderman, Princesa Elsa..."
                        value={item.costumeName}
                        onChange={(e) => updateItem(idx, { costumeName: e.target.value })}
                        className="w-full px-3.5 py-3 bg-white border border-stone-300 rounded-xl text-sm"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Piezas *
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(idx, {
                                piecesCount: String(
                                  Math.max(1, Number(item.piecesCount || 1) - 1)
                                ),
                              })
                            }
                            className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-300 font-bold text-lg text-slate-700 shrink-0"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={item.piecesCount}
                            onChange={(e) => updateItem(idx, { piecesCount: e.target.value })}
                            className="w-full px-2 py-2 bg-white border border-slate-300 rounded-xl text-sm text-center font-bold"
                            required
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(idx, {
                                piecesCount: String(Number(item.piecesCount || 1) + 1),
                              })
                            }
                            className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-300 font-bold text-lg text-slate-700 shrink-0"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Precio ($) {items.length > 1 ? '' : '(opcional aquí)'}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          placeholder="0.00"
                          value={item.unitPrice}
                          onChange={(e) => updateItem(idx, { unitPrice: e.target.value })}
                          className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold"
                        />
                      </div>
                    </div>

                    {showExtraCostume && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Categoría
                          </label>
                          <select
                            value={item.category}
                            onChange={(e) => updateItem(idx, { category: e.target.value })}
                            className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                          >
                            {categories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Detalle de piezas (opcional)
                          </label>
                          <input
                            type="text"
                            placeholder="Ej. vestido, corona, varita"
                            value={item.piecesDetail}
                            onChange={(e) => updateItem(idx, { piecesDetail: e.target.value })}
                            className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addItem}
                className="w-full py-3 rounded-xl border-2 border-dashed border-stone-300 bg-white hover:bg-stone-100 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <Plus className="w-4 h-4" />
                Agregar otro disfraz
              </button>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ¿Cuándo se lleva el disfraz?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setIsReservation(false)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border ${
                        !isReservation
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-stone-300'
                      }`}
                    >
                      Se lo lleva hoy
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsReservation(true)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border ${
                        isReservation
                          ? 'bg-sky-700 text-white border-sky-700'
                          : 'bg-white text-slate-700 border-stone-300'
                      }`}
                    >
                      Reserva (retira otro día)
                    </button>
                  </div>
                </div>

                <div className={`grid gap-3 ${isReservation ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                  {isReservation && (
                    <div>
                      <label className="block text-xs font-semibold text-sky-800 mb-1">
                        Fecha en que viene a retirar *
                      </label>
                      <input
                        type="date"
                        value={pickupDate}
                        onChange={(e) => {
                          setPickupDate(e.target.value);
                          const nextDay = new Date(e.target.value);
                          nextDay.setDate(nextDay.getDate() + 1);
                          setExpectedReturnDate(nextDay.toISOString().slice(0, 10));
                        }}
                        className="w-full px-3.5 py-2.5 bg-white border border-sky-300 rounded-xl text-sm"
                        required
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Fecha en que debe devolver *
                    </label>
                    <input
                      type="date"
                      value={expectedReturnDate}
                      onChange={(e) => setExpectedReturnDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                      required
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowExtraCostume(!showExtraCostume)}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                {showExtraCostume
                  ? '− Ocultar categoría y detalle de piezas'
                  : '+ Elegir categoría o anotar qué piezas lleva (opcional)'}
              </button>
            </section>

            {/* 3. Cobro y Garantía Opcional */}
            <section className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <h3 className="font-bold text-slate-800 text-base">3. Cobro y Garantía</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    ¿Cuánto se cobra? ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    placeholder="0.00"
                    value={rentalPrice}
                    onChange={(e) => setRentalPrice(e.target.value)}
                    className="w-full px-3.5 py-3 bg-white border border-slate-300 rounded-xl text-base font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    ¿Cómo paga?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CASH')}
                      className={`py-3 rounded-xl text-sm font-semibold border ${
                        paymentMethod === 'CASH'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-stone-300'
                      }`}
                    >
                      Efectivo
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('TRANSFER')}
                      className={`py-3 rounded-xl text-sm font-semibold border ${
                        paymentMethod === 'TRANSFER'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-stone-300'
                      }`}
                    >
                      Transferencia
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div>
                    <span className="font-semibold text-sm text-slate-800">
                      ¿Paga solo un abono / queda debiendo?
                    </span>
                    <p className="text-xs text-slate-500">
                      Actívalo si no paga completo hoy para llevar el saldo pendiente
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isPartialPayment}
                    onChange={(e) => setIsPartialPayment(e.target.checked)}
                    className="w-5 h-5 accent-teal-700 rounded"
                  />
                </label>

                {isPartialPayment && (
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        ¿Cuánto paga hoy? ($) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        max={netTotal}
                        placeholder="0.00"
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-bold"
                        required
                      />
                    </div>
                    <div className="flex flex-col justify-center">
                      <span className="text-xs text-slate-600">Queda debiendo:</span>
                      <span className="text-lg font-bold text-rose-700">
                        ${Math.max(0, netTotal - Number(paidAmount || 0)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-200">
                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div>
                    <span className="font-semibold text-sm text-slate-800">
                      ¿Deja garantía? (Opcional)
                    </span>
                    <p className="text-xs text-slate-500">
                      Actívalo solo si el cliente deja dinero, cédula u objeto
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
                  <div className="mt-3 space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        ¿Qué deja de garantía?
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {(
                          [
                            { id: 'CEDULA', label: 'Cédula' },
                            { id: 'PAPELETA', label: 'Papeleta' },
                            { id: 'PASAPORTE', label: 'Pasaporte' },
                            { id: 'CASH', label: 'Efectivo ($)' },
                            { id: 'OBJECT', label: 'Otros' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setGuaranteeType(opt.id)}
                            className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition ${
                              guaranteeType === opt.id
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-stone-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {guaranteeType === 'CASH' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Monto de garantía en efectivo ($) *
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
                    )}

                    {guaranteeType === 'OBJECT' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          ¿Qué objeto o documento deja? *
                        </label>
                        <input
                          type="text"
                          placeholder="Ej. Carnet de cooperativa, licencia..."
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

              <button
                type="button"
                onClick={() => setShowExtraPayment(!showExtraPayment)}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                {showExtraPayment
                  ? '− Ocultar descuento y notas'
                  : '+ Agregar descuento o nota (opcional)'}
              </button>

              {showExtraPayment && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Descuento ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      placeholder="0.00"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Notas adicionales (opcional)
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Paga saldo al retirar"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                    />
                  </div>
                </div>
              )}
            </section>

            <div className="flex items-center justify-between pt-2">
              <div>
                <p className="text-xs text-slate-500">Total a cobrar alquiler</p>
                <p className="text-2xl font-bold text-teal-700">${netTotal.toFixed(2)}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-3 rounded-xl border border-stone-300 text-slate-700 font-semibold text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm shadow-md disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : 'Guardar Alquiler'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
