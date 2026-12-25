/* eslint-disable react-refresh/only-export-components */
/* Who is signed in. The token stays in localStorage; the user is asked for again on every visit. */
import { createContext, useContext, useState, useEffect } from "react";
import PropTypes from "prop-types";
import { api } from "../api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));

  useEffect(() => {
    if (!token) return;
    api("/user", { token })
      .then(setUser)
      .catch((error) => {
        if (error.status === 401) forget();
      });
  }, [token]);

  const signIn = async (path, fields = {}) => {
    const data = await api(path, { body: fields });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    setToken(data.token);
    return data.token;
  };

  const forget = () => {
    localStorage.removeItem("token");
    setUser(null);
    setToken(null);
  };

  const signOut = () => {
    api("/logout", { token, body: {} }).catch(() => {});
    forget();
  };

  return <AuthContext.Provider value={{ user, token, signIn, signOut, forget, setUser }}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export function useAuth() {
  return useContext(AuthContext);
}
