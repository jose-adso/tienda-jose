import Button from '../../components/ui/Button';

const NotFound = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
    <h1 className="heading-1 mb-4">Esta página no existe</h1>
    <p className="muted mb-8">El enlace puede estar mal escrito o el producto ya no está publicado.</p>
    <div className="flex flex-wrap justify-center gap-3">
      <Button to="/shop">Ver productos</Button>
      <Button to="/" variant="outline">Ir al inicio</Button>
    </div>
  </div>
);

export default NotFound;
