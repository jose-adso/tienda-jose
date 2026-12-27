const AddressText = ({ address }) => (
  <>
    {/* Los pedidos antiguos guardaron nombre y apellido por separado, y `state` */}
    <span className="block">{address.name ?? `${address.firstName} ${address.lastName}`}</span>
    <span className="block">{address.address}</span>
    <span className="block">{address.city}, {address.department ?? address.state}</span>
  </>
);

export default AddressText;
