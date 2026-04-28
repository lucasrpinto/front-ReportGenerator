import { createContext, useContext, useState, ReactNode } from "react";

type AuthUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  expiresAt: string;
};

type LoginResponse = AuthUser & {
  accessToken: string;
};

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const LOGIN_URL = `${API_BASE_URL}/api/auth/login`;

function getStoredUser() {
  const stored = localStorage.getItem("user");

  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored) as AuthUser;
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

async function getErrorMessage(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  try {
    if (contentType.includes("application/json")) {
      const data = await response.json();
      return data?.detail || data?.message || data?.title || "Erro ao fazer login";
    }

    return (await response.text()) || "Erro ao fazer login";
  } catch {
    return "Erro ao fazer login";
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const initialUser = getStoredUser();

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem("accessToken") && !!initialUser;
  });

  const [user, setUser] = useState<AuthUser | null>(initialUser);

  const login = async (email: string, password: string) => {
    if (!email || !password) {
      throw new Error("Email e senha são obrigatórios");
    }

    const response = await fetch(LOGIN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      throw new Error(await getErrorMessage(response));
    }

    const data = (await response.json()) as LoginResponse;

    const userData = {
      id: data.id,
      fullName: data.fullName,
      email: data.email,
      role: data.role,
      expiresAt: data.expiresAt,
    };

    setUser(userData);
    setIsAuthenticated(true);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.removeItem("isAuthenticated");
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    localStorage.removeItem("isAuthenticated");
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return context;
};
