import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        api.get("/auth/me")
            .then((res) => setUser(res.data))
            .catch(() => setUser(null))
            .finally(() => setLoading(false));

        const interceptor = api.interceptors.response.use(
            (response) => response,
            (error) => {
                if (
                    error.response?.status === 401 &&
                    error.config?.url !== "/auth/login"
                ) {
                    setUser(null);
                }

                return Promise.reject(error);
            }
        );

        return () => {
            api.interceptors.response.eject(interceptor);
        };

    }, []);

    const login = async (email, password) => {

        const res = await api.post("/auth/login", {
            email,
            password
        });

        setUser(res.data.user);

        return res.data;
    };

    const register = async (name, email, password) => {

        const res = await api.post("/auth/register", {
            name,
            email,
            password
        });

        return res.data;
    };

    const logout = async () => {

        await api.post("/auth/logout");

        setUser(null);
    };

    return (
        <AuthContext.Provider value={{
            user,
            loading,
            login,
            register,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}