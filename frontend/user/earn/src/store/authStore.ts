import { create } from "zustand";
import { persist } from "zustand/middleware";

// Define TypeScript Interface for Auth State
interface AuthState {
    authToken: string | null;
    setAuthToken: (token: string) => void;
    clearAuthToken: () => void;
}

// Create Zustand Store with TypeScript
export const useAuthStore = create<AuthState>()(
    persist(
    (set) => ({
        authToken: null,
        setAuthToken: (token) => set({ authToken: token }),
        clearAuthToken: () => set({ authToken: null }),
    }),
    {
      name: "auth-storage", // LocalStorage key
    }
  )
);
