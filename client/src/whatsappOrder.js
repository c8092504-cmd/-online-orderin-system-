const orderMoney = value => `$${Number(value || 0).toFixed(2)}`;

/** Build the customer-review message from the complete, server-saved order snapshot. */
export function buildWhatsAppOrderMessage(order, businessName = 'SIP TEA', businessNumber = '') {
  const created = order?.createdAt ? new Date(order.createdAt) : null;
  const orderDate = created && Number.isFinite(created.getTime())
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(created)
    : 'Not available';
  const items = (Array.isArray(order?.items) ? order.items : []).map((item, index) => {
    const options = [
      item.size ? String(item.size).replace(/^./, character => character.toUpperCase()) : '',
      item.sweetness ? `${item.sweetness} sweet` : '',
      item.ice ? `${item.ice} ice` : '',
    ].filter(Boolean);
    const addons = (Array.isArray(item.addons) ? item.addons : [])
      .map(addon => `${addon.name}${Number(addon.price) > 0 ? ` (+${orderMoney(addon.price)})` : ''}`)
      .filter(Boolean);
    return [
      `${index + 1}. ${item.name}`,
      `   Qty: ${item.quantity}`,
      `   Unit Price: ${orderMoney(item.unitPrice)}`,
      ...(options.length ? [`   Options: ${options.join(' · ')}`] : []),
      ...(addons.length ? [`   Add-ons: ${addons.join(', ')}`] : []),
      `   Item Total: ${orderMoney(item.lineTotal)}`,
    ].join('\n');
  });
  const delivery = order?.type === 'pickup' ? 'Pickup' : `${order?.deliveryMethod || 'Delivery'} Delivery`;
  return [
    `🧋 *${businessName || 'SIP TEA'} — NEW ORDER*`,
    '━━━━━━━━━━━━━━━━━━',
    '',
    '🧾 *Order Information*',
    `Order Number: #${order?.orderNumber || ''}`,
    `Date: ${orderDate}`,
    '',
    '👤 *Customer Information*',
    `Name: ${order?.customer?.name || ''}`,
    `Phone: ${order?.customer?.phone || ''}`,
    '━━━━━━━━━━━━━━━━━━',
    '',
    '🥤 *ORDER ITEMS*',
    '',
    ...items,
    '',
    '━━━━━━━━━━━━━━━━━━',
    '',
    '💰 *PRICE SUMMARY*',
    `Subtotal: ${orderMoney(order?.subtotal)}`,
    `Discount: ${orderMoney(order?.discount)}`,
    `Delivery Fee: ${orderMoney(order?.deliveryFee)}`,
    `*TOTAL: ${orderMoney(order?.total)}*`,
    '',
    '━━━━━━━━━━━━━━━━━━',
    '',
    '🚚 *DELIVERY*',
    `Method: ${delivery}`,
    ...(order?.type === 'delivery' && order?.deliveryAddress ? [`Address: ${order.deliveryAddress}`] : []),
    ...(order?.instructions ? [`Instructions: ${order.instructions}`] : []),
    '',
    '━━━━━━━━━━━━━━━━━━',
    '',
    `Business WhatsApp: ${businessNumber ? `+${businessNumber}` : 'Not configured'}`,
    'Thank you for ordering from SIP TEA! 🧋',
  ].join('\n');
}

/** Create a complete UTF-8 WhatsApp URL; WhatsApp opens a draft and never sends it. */
export function buildWhatsAppOrderUrl(order, businessNumber, businessName = 'SIP TEA') {
  const number = String(businessNumber || '').replace(/\D/g, '');
  if (!number || !Array.isArray(order?.items) || !order.items.length) return { url: '', message: '' };
  const message = buildWhatsAppOrderMessage(order, businessName, number);
  return { url: `https://wa.me/${number}?text=${encodeURIComponent(message)}`, message };
}
