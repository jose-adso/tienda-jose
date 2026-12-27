import { FREE_SHIPPING_OVER, formatPrice } from '../../utils/pricing';

const Row = ({ label, value }) => (
  <div className="flex justify-between gap-4">
    <dt className="muted">{label}</dt>
    <dd className="tabular-nums">{value}</dd>
  </div>
);

// Recibe los importes ya calculados: getTotals() en el carrito o los del pedido guardado
const OrderSummary = ({ subtotal, shipping, tax, total, showShippingHint = false }) => (
  <div>
    {showShippingHint && shipping > 0 && (
      <div className="mb-5">
        <p className="text-sm mb-2">
          Te faltan <strong>{formatPrice(FREE_SHIPPING_OVER - subtotal)}</strong> para el envío gratis
        </p>
        <div className="h-1.5 rounded-full bg-dark-100 dark:bg-dark-800 overflow-hidden">
          <div className="h-full bg-dark-950 dark:bg-white" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_OVER) * 100)}%` }} />
        </div>
      </div>
    )}
    <dl className="space-y-2">
      <Row label="Subtotal" value={formatPrice(subtotal)} />
      <Row label="Envío" value={shipping === 0 ? 'Gratis' : formatPrice(shipping)} />
      <Row label="IVA (16%)" value={formatPrice(tax)} />
      <div className="flex justify-between gap-4 pt-3 border-t text-lg font-bold">
        <dt>Total</dt>
        <dd className="tabular-nums">{formatPrice(total)}</dd>
      </div>
    </dl>
  </div>
);

export default OrderSummary;
