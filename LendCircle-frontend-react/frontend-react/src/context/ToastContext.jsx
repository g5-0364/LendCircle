// ToastContext.jsx — the pop-up notifications in the bottom-right corner.
//
// Any component can call:
//   const { showToast } = useToast();
//   showToast('Loan created.', 'success');   // or 'error' / 'warning'
//
// How it works: a list of toasts is kept in state. Showing a toast adds one
// to the list; setTimeout removes it again after 4 seconds. Because the
// list is state, React redraws the corner every time it changes.
import { createContext, useContext, useState } from 'react';

const ToastContext = createContext(null);
let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  function removeToast(id) {
    setToasts((current) => current.filter((t) => t.id !== id));
  }

  function showToast(message, type = 'success') {
    const id = nextId++;
    setToasts((current) => [...current, { id, message, type }]);
    setTimeout(() => removeToast(id), 4000);
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* position: fixed in CSS keeps this in the corner on every page */}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span className="toast-text">{t.message}</span>
            <button className="toast-close" onClick={() => removeToast(t.id)} aria-label="Close">
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
