import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStrongPassword } from './password.js';
import { formatPrice, getDiscount, getTotals } from './pricing.js';
import { ROLES, getRoleLabel, isAdminRole } from './roles.js';

test('totales: IVA del 16 % y envío gratis solo por encima de $1,000', () => {
  assert.deepEqual(getTotals(1000), { subtotal: 1000, shipping: 99, tax: 160, total: 1259 });
  assert.deepEqual(getTotals(1000.01).shipping, 0);
  assert.equal(getTotals(300.3).tax, 48.05);
});

test('descuento: solo si el precio anterior es mayor', () => {
  assert.equal(getDiscount({ price: 80, comparePrice: 100 }), 20);
  assert.equal(getDiscount({ price: 100, comparePrice: 80 }), 0);
  assert.equal(getDiscount({ price: 100, comparePrice: null }), 0);
  assert.equal(formatPrice(1234.5), '$1,234.50');
});

test('contraseña: exige longitud, mayúscula, minúscula y símbolo', () => {
  assert.equal(isStrongPassword('Prueba!123'), true);
  for (const bad of ['Aa!1', 'prueba!123', 'PRUEBA!123', 'Prueba1234']) assert.equal(isStrongPassword(bad), false, bad);
});

test('roles: solo administrador y superadministrador entran al panel', () => {
  assert.deepEqual(ROLES.filter(isAdminRole), ['SUPERADMIN', 'ADMINISTRADOR']);
  assert.equal(getRoleLabel('DESCONOCIDO'), 'Usuario');
});
