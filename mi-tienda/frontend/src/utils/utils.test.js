import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isStrongPassword } from './password.js';
import { formatPrice, getDiscount, getTotals } from './pricing.js';
import { ROLES, getRoleLabel, isAdminRole, isSellerRole } from './roles.js';

test('totales: IVA del 19 %, sin centavos, y envío gratis solo por encima de $200.000', () => {
  assert.deepEqual(getTotals(200000), { subtotal: 200000, shipping: 15000, tax: 38000, total: 253000 });
  assert.deepEqual(getTotals(200001).shipping, 0);
  assert.equal(getTotals(180015).tax, 34203);
});

test('descuento: solo si el precio anterior es mayor', () => {
  assert.equal(getDiscount({ price: 80, comparePrice: 100 }), 20);
  assert.equal(getDiscount({ price: 100, comparePrice: 80 }), 0);
  assert.equal(getDiscount({ price: 100, comparePrice: null }), 0);
  assert.match(formatPrice(1234500), /^\$\s1\.234\.500$/);
});

test('contraseña: exige longitud, mayúscula, minúscula y símbolo', () => {
  assert.equal(isStrongPassword('Prueba!123'), true);
  for (const bad of ['Aa!1', 'prueba!123', 'PRUEBA!123', 'Prueba1234']) assert.equal(isStrongPassword(bad), false, bad);
});

test('roles: solo administrador y superadministrador controlan la tienda; el vendedor, solo lo suyo', () => {
  assert.deepEqual(ROLES.filter(isAdminRole), ['SUPERADMIN', 'ADMINISTRADOR']);
  assert.deepEqual(ROLES.filter(isSellerRole), ['SUPERADMIN', 'ADMINISTRADOR', 'VENDEDOR']);
  assert.equal(getRoleLabel('DESCONOCIDO'), 'Usuario');
});
