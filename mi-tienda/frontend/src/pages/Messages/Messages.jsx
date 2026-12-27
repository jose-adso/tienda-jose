import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiSend } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { usePolling } from '../../hooks/usePolling';
import { chatService } from '../../services/api';
import { getImageUrl } from '../../utils/imageUrl';
import { formatDateTime } from '../../utils/orders';
import { isAdminRole } from '../../utils/roles';

const topicOf = (chat) => chat.product?.name ?? 'Ayuda de la tienda';

const Chat = ({ id, side, onChange }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const logRef = useRef(null);
  const lastId = data?.messages.at(-1)?.id;

  const load = async (isActive = () => true) => {
    try {
      const response = await chatService.get(id, side);
      if (!isActive()) return;
      setData(response.data.data);
      setError('');
    } catch (err) {
      if (isActive()) setError(err.response?.data?.message || 'No pudimos cargar la conversación.');
    }
  };
  usePolling(load, 5000, [id, side]);

  useEffect(() => {
    if (!lastId) return;
    logRef.current.scrollTop = logRef.current.scrollHeight;
    onChange(); // al abrirla queda leída: actualizar la lista
  }, [lastId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    try {
      await chatService.send(id, side, draft);
      setDraft('');
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No pudimos enviar el mensaje');
    }
    setSending(false);
  };

  if (!data) return <p className="p-6 muted">{error || 'Cargando conversación…'}</p>;
  const { chat, messages } = data;

  return (
    <>
      <div className="flex items-center gap-3 p-4 border-b">
        {chat.product && <img src={getImageUrl(chat.product.images[0])} alt="" className="w-11 h-11 object-cover rounded-lg bg-dark-100 dark:bg-dark-800" />}
        <div className="min-w-0">
          <h2 className="font-semibold truncate">{chat.title}</h2>
          {chat.product ? <Link to={`/product/${chat.product.slug}`} className="link block truncate">{topicOf(chat)}</Link> : <p className="muted">{topicOf(chat)}</p>}
        </div>
      </div>
      <div ref={logRef} role="log" aria-label="Mensajes" tabIndex={0} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && <p className="muted text-center py-8">Escribe tu primer mensaje.</p>}
        {messages.map(({ id: messageId, body, mine, createdAt }) => (
          <div key={messageId} className={`max-w-[80%] w-fit ${mine ? 'ml-auto' : ''}`}>
            <p className={`px-4 py-2.5 rounded-xl whitespace-pre-line break-words ${mine ? 'bg-dark-950 text-white dark:bg-white dark:text-dark-950' : 'bg-dark-100 dark:bg-dark-800'}`}>
              <span className="sr-only">{mine ? 'Tú: ' : `${chat.title}: `}</span>
              {body}
            </p>
            <p className={`text-xs muted mt-1 ${mine ? 'text-right' : ''}`}>{formatDateTime(createdAt)}</p>
          </div>
        ))}
      </div>
      {error && <p role="alert" className="px-4 pb-2 text-red-600 dark:text-red-400">{error}</p>}
      <form onSubmit={handleSubmit} className="flex gap-2 p-4 border-t">
        <input className="input" aria-label="Mensaje" placeholder="Escribe un mensaje" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} autoComplete="off" />
        <Button type="submit" isLoading={sending} icon={<FiSend />} aria-label="Enviar mensaje" />
      </form>
    </>
  );
};

// Con `staff`, lo que preguntan los clientes; sin él, lo que pregunta quien lo abre.
// ?product=id y ?support=1 abren una conversación nueva o la que ya existía
const Messages = ({ staff = false }) => {
  const side = staff ? 'staff' : 'customer';
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const chatId = searchParams.get('chat');
  const productId = searchParams.get('product');
  const support = searchParams.has('support');
  const [chats, setChats] = useState(null);
  const [error, setError] = useState(false);

  const load = async (isActive = () => true) => {
    try {
      const { data } = await chatService.getAll(side);
      if (!isActive()) return;
      setChats(data.data.chats);
      setError(false);
    } catch {
      if (isActive()) setError(true);
    }
  };
  usePolling(load, 15000, [side, user.role]);

  useEffect(() => {
    if (staff || !(productId || support)) return;
    chatService
      .open(support ? { support: true } : { productId })
      .then(({ data }) => setSearchParams({ chat: data.data.chat.id }, { replace: true }))
      .catch((err) => {
        toast.error(err.response?.data?.message || 'No pudimos abrir la conversación');
        setSearchParams({}, { replace: true });
      });
  }, [productId, support]);

  return (
    <div className={staff ? '' : 'container-custom py-8 md:py-12'}>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className={staff ? 'text-2xl font-bold tracking-tight' : 'heading-2'}>Mensajes</h1>
        {!staff && !isAdminRole(user.role) && <Button variant="outline" to="/messages?support=1">Escribir a la administración</Button>}
      </div>

      <div className="card overflow-hidden md:grid md:grid-cols-[300px_1fr] h-[70vh] min-h-[420px]">
        <div className={`h-full overflow-y-auto md:border-r ${chatId ? 'hidden md:block' : ''}`}>
          {error && <p role="alert" className="p-4">No pudimos cargar tus mensajes. Lo intentaremos de nuevo.</p>}
          {!chats && !error && <p className="p-4 muted">Cargando mensajes…</p>}
          {chats?.length === 0 && (
            <p className="p-4 muted">{staff ? 'Aquí verás lo que te pregunten los clientes.' : 'Aún no tienes mensajes. Pregunta por un producto desde su página.'}</p>
          )}
          <ul className="divide-y">
            {chats?.map((chat) => (
              <li key={chat.id}>
                <Link
                  to={`?chat=${chat.id}`}
                  aria-current={chat.id === chatId ? 'true' : undefined}
                  className={`block p-4 hover:bg-dark-100 dark:hover:bg-dark-800 ${chat.id === chatId ? 'bg-dark-100 dark:bg-dark-800' : ''}`}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{chat.title}</span>
                    {chat.unread && <span className="ml-auto shrink-0 px-2 rounded-full bg-red-600 text-white text-xs leading-5">Nuevo</span>}
                  </span>
                  <span className="block text-sm truncate">{topicOf(chat)}</span>
                  <span className="block text-sm truncate text-dark-600 dark:text-dark-300">{chat.lastMessage.body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className={`h-full min-h-0 min-w-0 flex-col ${chatId ? 'flex' : 'hidden md:flex'}`}>
          {chatId ? (
            <>
              <Link to="?" className="link md:hidden inline-flex items-center gap-2 px-4 pt-3"><FiArrowLeft />Todos los mensajes</Link>
              <Chat key={chatId} id={chatId} side={side} onChange={load} />
            </>
          ) : (
            <p className="m-auto p-6 muted">Elige una conversación.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Messages;
