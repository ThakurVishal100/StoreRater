import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';

function AdminDashboard() {
    const [stats, setStats] = useState({ userCount: 0, storeCount: 0, ratingCount: 0 });
    const { token } = useAuth();

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await axios.get('http://localhost:8081/admin/dashboard', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setStats(res.data);
            } catch (error) {
                toast.error('Failed to fetch dashboard stats.');
                console.error(error);
            }
        };
        if (token) {
            fetchStats();
        }
    }, [token]);

    return (
        <div className="container mx-auto px-4">
            <h1 className="text-3xl font-bold text-gray-800 mb-6">Admin Dashboard</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold text-gray-700">Total Users</h2>
                    <p className="text-3xl font-bold text-blue-600 mt-2">{stats.userCount}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold text-gray-700">Total Stores</h2>
                    <p className="text-3xl font-bold text-green-600 mt-2">{stats.storeCount}</p>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold text-gray-700">Total Ratings</h2>
                    <p className="text-3xl font-bold text-yellow-600 mt-2">{stats.ratingCount}</p>
                </div>
            </div>
        </div>
    );
}

export default AdminDashboard;
