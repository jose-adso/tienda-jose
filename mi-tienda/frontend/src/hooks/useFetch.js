'use client';

import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';

export const useFetch = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = useCallback(
    async (fetchFunction, ...args) => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetchFunction(...args);
        setData(response.data);
        return response.data;
      } catch (err) {
        const message = err.response?.data?.message || 'Ocurrió un error';
        setError(message);
        toast.error(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return {
    data,
    loading,
    error,
    fetchData,
    setData,
    setError,
    reset,
  };
};

export default useFetch;
