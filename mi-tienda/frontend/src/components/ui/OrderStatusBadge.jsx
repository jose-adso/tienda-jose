import { ORDER_STATUS } from '../../utils/orders';

const OrderStatusBadge = ({ status }) => (
  <span className="inline-flex items-center gap-2 font-medium whitespace-nowrap">
    <span className={`w-2 h-2 rounded-full ${ORDER_STATUS[status]?.dot}`} aria-hidden />
    {ORDER_STATUS[status]?.label ?? status}
  </span>
);

export default OrderStatusBadge;
