import { create } from 'zustand';
import { authApi } from '@/lib/api';

interface Merchant {
  id?: string;
  _id?: string;
  shopDomain?: string;
  shop_domain?: string;
  email?: string;
  name?: string;
  plan: string;
  status?: string;
  createdAt?: string;
  created_at?: string;
  [key: string]: any;
}

interface AuthStore {
  merchant: Merchant | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (token: string) => Promise<void>;
  demoLogin: (shopDomain?: string) => Promise<void>;
  logout: () => void;
  refreshMerchant: () => Promise<void>;
}

const getToken = () => typeof window !== 'undefined' ? localStorage.getItem('flovix_token') : null;
const setToken = (t: string) => typeof window !== 'undefined' && localStorage.setItem('flovix_token', t);
const clearToken = () => typeof window !== 'undefined' && localStorage.removeItem('flovix_token');

export const useAuthStore = create<AuthStore>((set) => ({
  merchant: null,
  token: null,
  isLoading: false,
  isAuthenticated: false,

  login: async (token: string) => {
    set({ isLoading: true });
    try {
      setToken(token);
      const res = await authApi.getMe();
      set({ merchant: res.data, token, isAuthenticated: true, isLoading: false });
    } catch {
      clearToken();
      set({ isLoading: false });
    }
  },

  demoLogin: async (shopDomain?: string) => {
    set({ isLoading: true });
    try {
      const res = await authApi.demoLogin(shopDomain);
      const { token, merchant } = res.data;
      setToken(token);
      set({ merchant, token, isAuthenticated: true, isLoading: false });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: () => {
    clearToken();
    set({ merchant: null, token: null, isAuthenticated: false });
  },

  refreshMerchant: async () => {
    try {
      const res = await authApi.getMe();
      set({ merchant: res.data });
    } catch {}
  },
}));
