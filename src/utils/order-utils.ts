export const calculateDays = (start: string, end: string) => {
  if (!start || !end) return 1;
  const s = new Date(start);
  const e = new Date(end);
  if (e > s) {
    return Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
  }
  return 1;
};

/** Harga satu alat tambahan untuk seluruh masa sewanya. */
const addedItemTotal = (item: any) =>
  Number(item.pricePerDay || 0) * item.qty * (item.isCustom && item.isOneTimeFee ? 1 : calculateDays(item.startDate, item.endDate));

/** Rincian alat dan uang satu pesanan. Satu-satunya tempat menghitung sudah dibayar dan sisa tagihan. */
export const parseOrderItems = (data: any) => {
  const itemsParsed = (() => {
    try {
      if (data.itemsJson) {
        return JSON.parse(data.itemsJson);
      }
    } catch (e) {}
    return [];
  })();

  const hasParsedItems = itemsParsed.length > 0;
  const originalItems = hasParsedItems ? itemsParsed.filter((i: any) => !i.isAdded) : data.items ? data.items.split(/,\s*(?![^()]*\))/g).map((i: string) => {
    const match = i.match(/(.+?)\s*\((\d+)x\)$/);
    if (match) {
      return { name: match[1].trim(), qty: Number(match[2]), pricePerDay: 0 };
    }
    return { name: i, qty: 1, pricePerDay: 0 };
  }) : [];
  const addedItems = hasParsedItems ? itemsParsed.filter((i: any) => i.isAdded) : [];

  const globalDays = calculateDays(data.startDate, data.endDate);
  const originalSubtotal = originalItems.reduce((acc: number, item: any) => acc + (Number(item.pricePerDay || 0) * item.qty), 0) * globalDays;
  const addedTotalCalc = addedItems.reduce((acc: number, item: any) => acc + addedItemTotal(item), 0);

  // Total di sheet yang jadi patokan, karena kasir bisa mengubah grand total secara manual.
  const computed = Math.max(0, originalSubtotal + addedTotalCalc - Number(data.discountAmount || 0));
  const newGrandTotal = hasParsedItems && (data.total === undefined || data.total === '') ? computed : Number(data.total || 0);
  const subTotal = hasParsedItems ? originalSubtotal + addedTotalCalc : newGrandTotal + Number(data.discountAmount || 0);
  const discountAmount = Math.max(0, subTotal - newGrandTotal);

  let originalPaid = 0;
  let additionalPaid = 0;
  let sisaTagihan = 0;
  if (data.paymentStatus === 'Lunas') {
    // Sewa awal sudah lunas. Yang bisa tersisa hanya alat tambahan yang belum dibayar.
    additionalPaid = addedItems.reduce((acc: number, item: any) => {
      if (item.additionalPaymentStatus === 'Lunas') return acc + addedItemTotal(item);
      return item.additionalPaymentStatus === 'DP' ? acc + Number(item.additionalDpNominal || 0) : acc;
    }, 0);
    sisaTagihan = Math.max(0, addedTotalCalc - additionalPaid);
    originalPaid = Math.max(0, newGrandTotal - sisaTagihan - additionalPaid);
  } else {
    // Semua uang yang sudah masuk, termasuk untuk alat tambahan, dijumlahkan di kolom DP.
    originalPaid = Number(data.dpNominal || 0);
    sisaTagihan = Math.max(0, newGrandTotal - originalPaid);
  }

  return {
    originalItems,
    addedItems,
    hasParsedItems,
    globalDays,
    originalSubtotal,
    addedTotalCalc,
    subTotal,
    discountAmount,
    newGrandTotal,
    originalPaid,
    additionalPaid,
    sisaTagihan
  };
};

/** Items_JSON setelah pesanan dilunasi: semua alat tambahan ikut ditandai lunas. */
export const settleItems = (itemsJson: string) => {
  try {
    const items = JSON.parse(itemsJson || '[]');
    if (!Array.isArray(items) || !items.some((item: any) => item.isAdded)) return itemsJson;
    return JSON.stringify(items.map((item: any) => (item.isAdded ? { ...item, additionalPaymentStatus: 'Lunas' } : item)));
  } catch {
    return itemsJson;
  }
};
