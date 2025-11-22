import { create } from "zustand";
import { authAPI } from "../services/api";

const useAuthStore = create((set) => ({
	user: null,
	isAuthenticated: false,
	isLoading: true,

	setUser: (user) => set({ user, isAuthenticated: !!user }),

	login: async (credentials) => {
		const response = await authAPI.login(credentials);
		const { user, accessToken } = response.data;
		localStorage.setItem("accessToken", accessToken);
		set({ user, isAuthenticated: true });
		return response;
	},

	register: async (data) => {
		const response = await authAPI.register(data);
		return response;
	},

	logout: async () => {
		try {
			await authAPI.logout();
		} catch (error) {
			console.error("Logout error:", error);
		} finally {
			localStorage.removeItem("accessToken");
			set({ user: null, isAuthenticated: false });
		}
	},

	checkAuth: async () => {
		const token = localStorage.getItem("accessToken");
		if (!token) {
			set({ isLoading: false, isAuthenticated: false, user: null });
			return;
		}

		try {
			const response = await authAPI.getCurrentUser();
			set({ user: response.data, isAuthenticated: true, isLoading: false });
		} catch (error) {
			console.error("Check auth error:", error);
			localStorage.removeItem("accessToken");
			set({ user: null, isAuthenticated: false, isLoading: false });
		}
	},

	updateUser: (userData) =>
		set((state) => ({
			user: { ...state.user, ...userData },
		})),
}));

export default useAuthStore;
