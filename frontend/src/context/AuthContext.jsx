import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  getToken,
  getStoredUser,
  login as loginRequest,
  loginWithGoogle as loginWithGoogleRequest,
  signup as signupRequest,
  fetchCurrentUser,
  logout as logoutRequest,
  isAdmin,
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(!!getToken());

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const profile = await fetchCurrentUser();
      setUser(profile);
      return profile;
    } catch {
      logoutRequest();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (username, password) => {
    const profile = await loginRequest(username, password);
    setUser(profile);
    return profile;
  };

  const loginWithGoogle = async (credential) => {
    const profile = await loginWithGoogleRequest(credential);
    setUser(profile);
    return profile;
  };

  const signup = async (payload) => {
    return signupRequest(payload);
  };

  const logout = () => {
    logoutRequest();
    setUser(null);
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    isAdmin: isAdmin(user),
    login,
    loginWithGoogle,
    signup,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
