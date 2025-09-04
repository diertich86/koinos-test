import React, { useEffect, useState } from 'react';
import { useData } from '../state/DataContext';
import { Link } from 'react-router-dom';
import '../styles/Items.css';

function Items() {
  const { items, meta, loading, error, fetchItems } = useData();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isDebouncing, setIsDebouncing] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetchItems(signal, { q: debouncedQuery, page: meta.page || 1, pageSize: meta.pageSize || 10 }).catch(err => {
      if (err?.name === 'AbortError') return;
      console.error(err);
    });

    return () => {
      controller.abort();
    };
  }, [fetchItems, debouncedQuery]);

  useEffect(() => {
    if (query !== debouncedQuery) {
      setIsDebouncing(true);
    }

    const timeoutId = setTimeout(() => {
      setDebouncedQuery(query);
      setIsDebouncing(false);
    }, 1000);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [query, debouncedQuery]);

  const goToPage = (page) => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchItems(signal, { q: debouncedQuery, page, pageSize: meta.pageSize || 10 }).catch(() => {});
  };

  const changePageSize = (pageSize) => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchItems(signal, { q: debouncedQuery, page: 1, pageSize }).catch(() => {});
  };

  const Controls = (
    <div className="controls-section">
      <div className="search-container">
        <label htmlFor="search" className="labels">Buscar</label>
        {isDebouncing ? (
          <div className="loading-spinner search-icon" />
        ) : (
          <span className="search-icon">🔍</span>
        )}
        <input
          id="search"
          className={`search-input ${isDebouncing ? 'debouncing' : ''}`}
          aria-label="Buscar elementos"
          placeholder={isDebouncing ? "Buscando..." : "Buscar elementos por nombre"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="page-size-container">
        <div>
          <label htmlFor="pageSize" className="labels">Items por página</label>
        </div>

        <select
          id="pageSize"
          className="page-size-select"
          value={meta.pageSize || 10}
          onChange={(e) => changePageSize(parseInt(e.target.value, 10))}
          disabled={loading}
        >
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
        </select>
      </div>
    </div>
  );


  return (
    <div className="items-container">
      <div className="content-section">
        <h1 className="items-title">Gestión de Elementos</h1>
        {Controls}
      </div>

      {error && (
        <div role="alert" className="error-message">
          ⚠️ Error: {String(error.message || error)}
        </div>
      )}

      <div className="content-section items-list-container">
        <table className="items-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th className="head-center">Categoria</th>
              <th className="head-right">Precio</th>
            </tr>
          </thead>
          <tbody>
            {loading && !items.length ? (
              Array.from({ length: 10 }, (_, index) => (
                <tr key={index} className="skeleton-row">
                  <td><div className="skeleton-bar" /></td>
                  <td><div className="skeleton-bar" /></td>
                  <td><div className="skeleton-bar" /></td>
                </tr>
              ))
            ) : items.length > 0 ? (
              items.map((item) => (
                <tr key={item.id} className="item-row">
                  <td className="item-name">
                    <Link to={'/items/' + item.id} className="item-link">📦 {item.name}</Link>
                  </td>
                  <td className="item-category">{item.category}</td>
                  <td className="item-price">${item.price}</td>
                </tr>
              ))
            ) : debouncedQuery ? (
              <tr className="no-results-row">
                <td colSpan={3} className="no-results-message">
                  <div className="no-results-content">
                    <span className="no-results-icon">🔍</span>
                    <div className="no-results-text">
                      <h3>No se encontraron resultados</h3>
                      <p>No hay elementos que coincidan con "{debouncedQuery}"</p>
                      <small>Intenta con otros términos de búsqueda</small>
                    </div>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="content-section pagination-container">
        <div className="pagination-controls">
          <div className="pagination-buttons">
            <button 
              className="pagination-button"
              aria-label="Página anterior" 
              disabled={loading || meta.page <= 1} 
              onClick={() => goToPage((meta.page || 1) - 1)}
            >
              ← Anterior
            </button>
            <button 
              className="pagination-button"
              aria-label="Página siguiente" 
              disabled={loading || meta.page >= meta.totalPages} 
              onClick={() => goToPage((meta.page || 1) + 1)}
            >
              Siguiente →
            </button>
          </div>
          <div className="pagination-info">
            <span className="page-info" aria-live="polite">
              Página {meta.page} de {meta.totalPages}
            </span>
            <span className="total-info">
              Total: {meta.total} elementos
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Items;