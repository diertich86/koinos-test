import React, { createContext, useCallback, useContext, useState } from 'react';

const DataContext = createContext();

export function DataProvider({ children }) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1, q: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchItems = useCallback(async (signal, { q = '', page = 1, pageSize = 10 } = {}) => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    params.set('page', String(page));
    params.set('pageSize', String(pageSize));
    const url = `http://localhost:3001/api/items?${params.toString()}`;

    try {
      const res = await fetch(url, { signal });
      const json = await res.json();
      if (signal && signal.aborted) return;
      setItems(json.items || []);
      setMeta({
        page: json.page || page,
        pageSize: json.pageSize || pageSize,
        total: json.total || 0,
        totalPages: json.totalPages || 1,
        q
      });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <DataContext.Provider value={{ items, meta, loading, error, fetchItems }}>
      {children}
    </DataContext.Provider>
  );
}

export const useData = () => useContext(DataContext);