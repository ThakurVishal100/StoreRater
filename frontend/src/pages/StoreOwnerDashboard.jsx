import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { FaStar } from 'react-icons/fa';

function StoreOwnerDashboard() {
    const [dashboardData, setDashboardData] = useState({ averageRating: 0, ratings: [] });
    const [loading, setLoading] = useState(true);
    const { token } = useAuth();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await axios.get('http://localhost:8081/owner/dashboard', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setDashboardData(res.data);
            } catch (error) {
                toast.error(error.response?.data?.error || 'Failed to fetch dashboard data.');
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        if (token) {
            fetchData();
        }
    }, [token]);

    if (loading) return <p>Loading...</p>;

    return (
        <div className="container mx-auto px-4">
            <h1 className="text-3xl font-bold text-gray-800 mb-6">Store Dashboard</h1>
            <div className="bg-white p-6 rounded-lg shadow-md mb-8">
                <h2 className="text-xl font-semibold text-gray-700">Average Store Rating</h2>
                <div className="flex items-center mt-2">
                    <FaStar size={32} color="#ffc107" />
                    <p className="text-4xl font-bold text-gray-800 ml-3">
                        {parseFloat(dashboardData.averageRating).toFixed(2)}
                    </p>
                </div>
            </div>

            <h2 className="text-2xl font-bold text-gray-800 mb-4">User Ratings</h2>
            <div className="bg-white shadow-md rounded-lg overflow-hidden">
                <table className="min-w-full leading-normal">
                    <thead>
                        <tr>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">User Name</th>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Rating</th>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {dashboardData.ratings.map((rating, index) => (
                            <tr key={index}>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">{rating.name}</td>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
                                    <div className="flex items-center">
                                        {rating.rating} <FaStar className="ml-1" color="#ffc107" />
                                    </div>
                                </td>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">{new Date(rating.updated_at).toLocaleDateString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default StoreOwnerDashboard;
