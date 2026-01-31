import { useEffect, useState } from 'react';
import { api } from '../utils/api';
import { Trash2, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AdminDashboard = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const { logout } = useAuth();

    useEffect(() => {
        loadUsers();
    }, []);



    const loadUsers = async () => {
        try {
            const data = await api.getUsers();
            setUsers(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleToggleStatus = async (id: number, currentStatus: number) => {
        const newStatus = currentStatus === 1 ? 0 : 1;
        const action = newStatus === 1 ? 'تعيل (Activate)' : 'إيقاف (Stop)';
        if (!confirm(`Are you sure you want to ${action} this user?`)) return;

        try {
            await api.toggleUserStatus(id, newStatus === 1);
            loadUsers();
        } catch (e) {
            alert('Error updating status');
        }
    };

    const handleRenew = async (id: number, months: number) => {
        if (!confirm(`Add ${months} months to subscription?`)) return;
        try {
            await api.renewSubscription(id, months);
            loadUsers();
        } catch (e) {
            alert('Error renewing');
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Delete user? This removes all their data.')) return;
        try {
            await api.deleteUser(id);
            loadUsers();
        } catch (e) {
            alert('Error deleting');
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 text-white p-8 dir-rtl" dir="rtl">
            <header className="flex justify-between items-center mb-10 border-b border-slate-700 pb-4">
                <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
                    لوحة تحكم المسؤول
                </h1>
                <button
                    onClick={logout}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-red-400 transition"
                >
                    <LogOut size={18} />
                    تسجيل الخروج
                </button>
            </header>

            <div className="grid md:grid-cols-1 gap-8">
                {/* Users List */}
                <div className="md:col-span-2 space-y-4">
                    <h2 className="text-xl font-bold mb-4">الأعضاء المشتركين ({users.length})</h2>
                    {loading ? <p>جاري التحميل...</p> : (
                        <div className="grid gap-4">
                            {users.map(user => {
                                const isExpired = new Date(user.subscription_expiry) < new Date();
                                const isActive = user.is_active === 1;

                                return (
                                    <div key={user.id} className={`bg-slate-800 p-6 rounded-xl border ${isActive ? 'border-slate-700' : 'border-red-900 bg-red-900/10'} flex flex-col md:flex-row justify-between items-center gap-4`}>
                                        <div className="text-right flex-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-lg font-bold text-white">{user.username}</h3>
                                                {!isActive && <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded">محظور</span>}
                                            </div>
                                            <p className={`text-sm ${isExpired ? 'text-red-400' : 'text-emerald-400'}`}>
                                                ينتهي الاشتراك: {user.subscription_expiry}
                                                {isExpired && " (منتهي)"}
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleToggleStatus(user.id, user.is_active)}
                                                className={`px-3 py-1 text-sm rounded border ${isActive ? 'bg-red-900/50 text-red-300 border-red-700 hover:bg-red-900' : 'bg-emerald-900/50 text-emerald-300 border-emerald-700 hover:bg-emerald-900'}`}
                                            >
                                                {isActive ? 'إيقاف الحساب' : 'تفعيل الحساب'}
                                            </button>
                                            <button
                                                onClick={() => handleRenew(user.id, 12)}
                                                className="px-3 py-1 bg-blue-900/50 text-blue-300 border border-blue-700 rounded text-sm hover:bg-blue-900"
                                            >
                                                تجديد سنة
                                            </button>
                                            <button
                                                onClick={() => handleDelete(user.id)}
                                                className="px-3 py-1 bg-red-900/50 text-red-300 border border-red-700 rounded text-sm hover:bg-red-900"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>



            </div>
        </div>
    );
};

export default AdminDashboard;
