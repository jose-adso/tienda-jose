import { useEffect } from 'react';

// Llama a `load` ahora y cada `ms`. Recibe una función que dice si su respuesta aún interesa
export const usePolling = (load, ms, deps) => {
  useEffect(() => {
    let active = true;
    const run = () => load(() => active);
    run();
    const timer = setInterval(run, ms);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, deps);
};
