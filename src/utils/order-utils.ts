export const calculateDays = (start: string, end: string) => {
  if (!start || !end) return 1;
  const s = new Date(start);
  const e = new Date(end);
  if (e > s) {
    return Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
  }
  return 1;
};

export const parseOrderItems = (data: any) => {
  const itemsParsed = (() => {
    try {
      if (data.itemsJson) {
        return JSON.parse(data.itemsJson);
      }
    } catch (e) {}
    return [];
  })();

  const originalItems = itemsParsed.length > 0 ? itemsParsed.filter((i:any) => !i.isAdded) : data.items ? data.items.split(/,\s*(?![^()]*\))/g).map((i: string) => {
    const match = i.match(/(.+?)\s*\((\d+)x\)$/);
    if (match) {
      return { name: match[1].trim(), qty: Number(match[2]), pricePerDay: 0 };
    }
    return { name: i, qty: 1, pricePerDay: 0 };
  }) : [];
  
  const addedItems = itemsParsed.length > 0 ? itemsParsed.filter((i:any) => i.isAdded) : [];
  const hasParsedItems = itemsParsed.length > 0;

  const globalDays = calculateDays(data.startDate, data.endDate);
  
  const originalTotalCalc = originalItems.reduce((acc: number, item: any) => acc + (Number(item.pricePerDay || 0) * item.qty), 0) * globalDays;
  const originalSubtotal = hasParsedItems ? originalTotalCalc : 0;
  
  const addedTotalCalc = addedItems.reduce((acc: number, item: any) => {
    const isOneTimeFee = item.isCustom && item.isOneTimeFee;
    const days = isOneTimeFee ? 1 : calculateDays(item.startDate, item.endDate);
    return acc + (Number(item.pricePerDay || 0) * item.qty * days);
  }, 0);

  const subTotal = hasParsedItems ? originalSubtotal + addedTotalCalc : Number(data.total || 0) + Number(data.discountAmount || 0);
  const discountAmount = Number(data.discountAmount || 0);
  const newGrandTotal = Math.max(0, subTotal - discountAmount);

  // Calculate how much has already been paid
  // - Lunas: paid full originalSubtotal minus discount
  // - DP or Booking with dpNominal: paid the dpNominal amount
  // - Otherwise: nothing paid yet
  let originalPaid = 0;
  if (data.paymentStatus === 'Lunas') {
    originalPaid = hasParsedItems ? Math.max(0, originalSubtotal - discountAmount) : Number(data.total || 0);
  } else if (Number(data.dpNominal || 0) > 0) {
    // Covers both 'DP' status and 'Booking' status with DP payment
    originalPaid = Number(data.dpNominal);
  }
  
  let additionalPaid = 0;
  if (hasParsedItems) {
    addedItems.forEach((item: any) => {
      if (item.additionalPaymentStatus === 'Lunas') {
        const isOneTimeFee = item.isCustom && item.isOneTimeFee;
        const days = isOneTimeFee ? 1 : calculateDays(item.startDate, item.endDate);
        additionalPaid += Number(item.pricePerDay || 0) * item.qty * days;
      } else if (item.additionalPaymentStatus === 'DP') {
        additionalPaid += Number(item.additionalDpNominal || 0);
      }
    });
  }
  
  const sisaTagihan = hasParsedItems ? Math.max(0, newGrandTotal - originalPaid - additionalPaid) : Math.max(0, Number(data.total || 0) - originalPaid);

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
