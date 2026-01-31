const API_URL = 'http://localhost:3001/api';

const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
    };
};

export const api = {
    // Auth
    register: async (credentials: any) => {
        const res = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'Registration failed');
        }
        return res.json();
    },
    login: async (credentials: any) => {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'Login failed');
        }
        return res.json();
    },

    // Super Admin
    getUsers: async () => {
        const res = await fetch(`${API_URL}/users`, { headers: getHeaders() });
        return res.json();
    },
    toggleUserStatus: async (userId: number, isActive: boolean) => {
        const res = await fetch(`${API_URL}/users/${userId}/status`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify({ is_active: isActive ? 1 : 0 })
        });
        return res.json();
    },
    renewSubscription: async (userId: number, months: number) => {
        const res = await fetch(`${API_URL}/users/${userId}/renew`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify({ months })
        });
        return res.json();
    },
    deleteUser: async (userId: number) => {
        const res = await fetch(`${API_URL}/users/${userId}`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        return res.json();
    },

    // Tenant / Student Data
    getStudents: async () => {
        const res = await fetch(`${API_URL}/students`, { headers: getHeaders() });
        if (!res.ok) throw new Error('Failed to fetch students');
        return res.json();
    },
    syncStudents: async (students: any[]) => {
        const res = await fetch(`${API_URL}/students/sync`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ students })
        });
        if (!res.ok) throw new Error('Failed to sync');
        return res.json();
    },
    deleteAllStudents: async () => {
        const res = await fetch(`${API_URL}/students`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        return res.json();
    },

    // Payment
    initiatePayment: async (amount: number = 500) => {
        const res = await fetch(`${API_URL}/payment/request`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ amount })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.details?.message || err.error || "Payment initiation failed");
        }
        return res.json();
    }
};
