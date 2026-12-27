import prisma from '../config/db.js';

const notFound = () => Object.assign(new Error('Dirección no encontrada'), { status: 404 });

const clearDefault = (tx, userId) =>
  tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });

export const listAddresses = (userId) =>
  prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] });

// La primera dirección siempre es la predeterminada: mientras haya direcciones, hay exactamente una
export const createAddress = (userId, data, makeDefault) =>
  prisma.$transaction(async (tx) => {
    const isDefault = makeDefault || (await tx.address.count({ where: { userId } })) === 0;
    if (isDefault) await clearDefault(tx, userId);
    return tx.address.create({ data: { ...data, userId, isDefault } });
  });

export const updateAddress = (userId, id, data, makeDefault) =>
  prisma.$transaction(async (tx) => {
    if (!(await tx.address.findFirst({ where: { id, userId } }))) throw notFound();
    if (makeDefault) await clearDefault(tx, userId);
    return tx.address.update({ where: { id }, data: { ...data, ...(makeDefault && { isDefault: true }) } });
  });

// Al borrar la predeterminada, pasa a serlo la más reciente de las que quedan
export const deleteAddress = (userId, id) =>
  prisma.$transaction(async (tx) => {
    const address = await tx.address.findFirst({ where: { id, userId } });
    if (!address) throw notFound();
    await tx.address.delete({ where: { id } });
    if (!address.isDefault) return;
    const next = await tx.address.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
    if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
  });
