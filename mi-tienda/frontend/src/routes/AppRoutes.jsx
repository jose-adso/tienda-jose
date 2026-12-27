import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import PrivateRoute from '../components/common/PrivateRoute';
import AdminRoute, { AdminOnly } from '../components/common/AdminRoute';
import Home from '../pages/Home/Home';
import Shop from '../pages/Shop/Shop';
import Product from '../pages/Product/Product';
import Cart from '../pages/Cart/Cart';
import Checkout from '../pages/Checkout/Checkout';
import Order from '../pages/Order/Order';
import Login from '../pages/Login/Login';
import Register from '../pages/Register/Register';
import Messages from '../pages/Messages/Messages';
import Profile from '../pages/Profile/Profile';
import NotFound from '../pages/NotFound/NotFound';

// Los clientes no necesitan descargar el panel
const AdminLayout = lazy(() => import('../components/layout/AdminLayout'));
const AdminDashboard = lazy(() => import('../pages/Admin/AdminDashboard'));
const AdminProducts = lazy(() => import('../pages/Admin/AdminProducts'));
const AdminOrders = lazy(() => import('../pages/Admin/AdminOrders'));
const AdminSellers = lazy(() => import('../pages/Admin/AdminSellers'));
const AdminUsers = lazy(() => import('../pages/Admin/AdminUsers'));

const privatePage = (page) => <PrivateRoute>{page}</PrivateRoute>;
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
      <Route path="messages" element={privatePage(<Messages key="mine" />)} />
      <Route path="profile" element={privatePage(<Profile />)} />
      <Route path="*" element={<NotFound />} />
    </Route>
    <Route
      path="/admin"
      element={
        <AdminRoute>
          <Suspense fallback={null}>
            <AdminLayout />
          </Suspense>
        </AdminRoute>
      }
    >
      <Route index element={<AdminOnly><AdminDashboard /></AdminOnly>} />
      <Route path="orders" element={<AdminOnly><AdminOrders key="all" /></AdminOnly>} />
      <Route path="sales" element={<AdminOrders key="sales" mine />} />
      <Route path="messages" element={<Messages key="staff" staff />} />
      <Route path="products" element={<AdminProducts />} />
      <Route path="sellers" element={<AdminOnly><AdminSellers /></AdminOnly>} />
      <Route path="users" element={<AdminOnly><AdminUsers /></AdminOnly>} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
);

export default AppRoutes;
