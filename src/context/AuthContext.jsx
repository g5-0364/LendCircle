// AuthContext.jsx — remembers who is logged in, for the whole app.
//
// Context lets any component read the user without passing it down as a
// prop through every level. Components call  useAuth()  to get it.
//
// The user is also saved in localStorage, so a page refresh keeps them
// logged in.
import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'lendcircle_user';

export function AuthProvider({ children }) {
  // The function passed to useState runs only once, on first render:
  // it reads any saved user from localStorage.
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  });

  function login(userData) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    setUser(userData); // React re-renders, and the app now shows the dashboard
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null); // React re-renders, and the login screen shows again
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// A custom hook: a short way to read the context in any component.
export function useAuth() {
  return useContext(AuthContext);
}
