import prisma from '../config/db.js';
import { formatProduct } from '../utils/query.js';
import { recordActivity } from './activityService.js';
import { adminIds, markRead, notify, sellerIds } from './notificationService.js';
import { httpError, isSoldBy, ownedBy } from './orderService.js';

const isAdmin = (user) => ['ADMINISTRADOR', 'SUPERADMIN'].includes(user.role);
const isStaff = (user) => isAdmin(user) || user.role === 'VENDEDOR';

// Dos bandejas: lo que pregunto como cliente y lo que me preguntan. El chat de un producto lo
// atiende solo quien lo vende; el de ayuda (sin producto), cualquier administrador.
// La bandeja la elige quien llama: el SUPERADMIN puede escribir como cliente y responderse como tienda
const inbox = (user, side) => {
  if (side === 'customer') return { customerId: user.id };
  // Imprescindible: Prisma ignora un OR vacío dentro de AND, y sin filtro se vería cualquier chat
  if (!isStaff(user)) throw httpError(403, 'No tienes permiso para realizar esta acción');
  const mine = { productId: { not: null }, product: ownedBy(user) };
  return isAdmin(user) ? { OR: [mine, { productId: null }] } : mine;
};

const include = {
  customer: { select: { name: true } },
  product: { select: { id: true, name: true, slug: true, images: true, sellerId: true, seller: { select: { name: true, role: true } } } },
  messages: { orderBy: { createdAt: 'desc' }, take: 1 },
};

// El rol SUPERADMIN no se muestra a nadie: sus productos y respuestas son «de la tienda»
const sellerName = (seller) => (seller && seller.role !== 'SUPERADMIN' ? seller.name : 'Tienda');

const toChat = (chat, side) => {
  const [last] = chat.messages;
  const readAt = side === 'customer' ? chat.customerReadAt : chat.staffReadAt;
  const { id, name, slug, images } = chat.product ? formatProduct(chat.product) : {};
  return {
    id: chat.id,
    title: side === 'staff' ? chat.customer.name : chat.product ? sellerName(chat.product.seller) : 'Administración',
    product: chat.product && { id, name, slug, images },
    lastMessage: last && { body: last.body, createdAt: last.createdAt },
    unread: Boolean(last) && last.fromCustomer === (side === 'staff') && !(readAt >= last.createdAt),
  };
};

const linkTo = (side, id) => `${side === 'staff' ? '/admin' : ''}/messages?chat=${id}`;

export const listChats = async (user, side) => {
  const chats = await prisma.conversation.findMany({
    where: { AND: [inbox(user, side), { messages: { some: {} } }] },
    orderBy: { updatedAt: 'desc' },
    take: 100, // shortcut: las 100 más recientes, paginar si alguien las supera
    include,
  });
  return chats.map((chat) => toChat(chat, side));
};

// Abre la conversación con quien vende el producto o, sin producto, con la administración
export const openChat = async (user, productId) => {
  if (productId) {
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { sellerId: true } });
    if (!product) throw httpError(404, 'Producto no encontrado');
    if (isStaff(user) && isSoldBy(user, product)) throw httpError(400, 'Este producto lo vendes tú');
  } else if (isAdmin(user)) {
    throw httpError(400, 'Ya formas parte de la administración');
  }
  const key = `${user.id}:${productId ?? 'support'}`; // única: dos clics a la vez no crean dos chats
  // Sin `include`, para que la base lo resuelva en una sola operación
  await prisma.conversation.upsert({ where: { key }, update: {}, create: { key, customerId: user.id, productId } });
  const chat = await prisma.conversation.findUnique({ where: { key }, include });
  return toChat(chat, 'customer');
};

const findChat = async (user, id, side) => {
  const chat = await prisma.conversation.findFirst({ where: { AND: [{ id }, inbox(user, side)] }, include });
  if (!chat) throw httpError(404, 'Conversación no encontrada');
  return chat;
};

const readField = (side) => (side === 'customer' ? 'customerReadAt' : 'staffReadAt');

// Leer una conversación la marca como leída, junto con su aviso
export const readChat = async (user, id, side) => {
  const chat = await findChat(user, id, side);
  const messages = await prisma.message.findMany({
    where: { conversationId: id },
    orderBy: { createdAt: 'desc' },
    take: 200, // shortcut: los 200 últimos, paginar si se necesitan los anteriores
    select: { id: true, body: true, fromCustomer: true, createdAt: true },
  });
  if (toChat(chat, side).unread) {
    // Hasta el último leído, no hasta ahora: uno que llegue entretanto debe seguir sin leer
    await prisma.conversation.updateMany({ where: { id }, data: { [readField(side)]: messages[0].createdAt, updatedAt: chat.updatedAt } });
  }
  await markRead(user, linkTo(side, id));
  return {
    chat: toChat(chat, side),
    messages: messages.reverse().map(({ fromCustomer, ...message }) => ({ ...message, mine: fromCustomer === (side === 'customer') })),
  };
};

export const sendMessage = async (user, id, side, body) => {
  const chat = await findChat(user, id, side);
  const fromCustomer = side === 'customer';
  const { createdAt, id: messageId } = await prisma.message.create({ data: { conversationId: id, fromCustomer, body } });
  await prisma.conversation.update({ where: { id }, data: { [readField(side)]: createdAt } });

  const about = chat.product ? ` sobre ${chat.product.name}` : '';
  if (fromCustomer) {
    await notify(chat.product ? await sellerIds(chat.product.sellerId) : await adminIds(), {
      audience: chat.product ? 'seller' : 'admin',
      text: `Mensaje de ${chat.customer.name}${about}`,
      link: linkTo('staff', id),
    });
  } else {
    // Solo que respondió: el contenido del chat es privado
    await recordActivity(user.id, 'REPLY', chat.product ? `Respondió una pregunta${about}` : 'Respondió en el chat de ayuda');
    await notify([chat.customerId], {
      audience: 'customer',
      text: `${toChat(chat, 'customer').title} te respondió${about}`,
      link: linkTo('customer', id),
    });
  }
  return { id: messageId, body, createdAt, mine: true };
};
