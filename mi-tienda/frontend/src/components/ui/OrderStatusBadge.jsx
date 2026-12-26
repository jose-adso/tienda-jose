import { ORDER_STATUS } from '../../utils/orders';

const OrderStatusBadge = ({ status }) => (
  <span className={`inline-block px-2.5 py-1 rounded-md text-sm font-medium whitespace-nowrap ${ORDER_STATUS[status]?.className}`}>
    {ORDER_STATUS[status]?.label ?? status}
  </span>
);

export default OrderStatusBadge;
