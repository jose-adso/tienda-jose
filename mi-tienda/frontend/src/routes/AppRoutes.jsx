import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import PrivateRoute from '../components/common/PrivateRoute';
import AdminRoute from '../components/common/AdminRoute';
import Home from '../pages/Home/Home';
import Shop from '../pages/Shop/Shop';
import Product from '../pages/Product/Product';
import Cart from '../pages/Cart/Cart';
import Checkout from '../pages/Checkout/Checkout';
import Order from '../pages/Order/Order';
import Login from '../pages/Login/Login';
import Register from '../pages/Register/Register';
import Profile from '../pages/Profile/Profile';
import NotFound from '../pages/NotFound/NotFound';

// Los clientes no necesitan descargar el panel
const AdminProducts = lazy(() => import('../pages/Admin/AdminProducts'));
const AdminOrders = lazy(() => import('../pages/Admin/AdminOrders'));

const privatePage = (page) => <PrivateRoute>{page}</PrivateRoute>;
const adminPage = (page) => (
  <AdminRoute>
    <Suspense fallback={<p className="muted">Cargando…</p>}>{page}</Suspense>
  </AdminRoute>
);

const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Layout />}>
      <Route index element={<Home />} />
      <Route path="shop" element={<Shop />} />
      <Route path="product/:slug" element={<Product />} />
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route path="cart" element={<Cart />} />
      <Route path="checkout" element={privatePage(<Checkout />)} />
      <Route path="orders/:id" element={privatePage(<Order />)} />
      <Route path="profile" element={privatePage(<Profile />)} />
      <Route path="admin/products" element={adminPage(<AdminProducts />)} />
      <Route path="admin/orders" element={adminPage(<AdminOrders />)} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
);

export default AppRoutes;
