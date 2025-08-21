import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import { FaStar } from "react-icons/fa";

// Star Rating Component
const StarRating = ({ rating, onRating }) => {
  const [hover, setHover] = useState(null);
  return (
    <div className="flex space-x-1">
      {[...Array(5)].map((_, index) => {
        const ratingValue = index + 1;
        return (
          <label key={index}>
            <input
              type="radio"
              name={`rating-${Math.random()}`} 
              className="hidden"
              value={ratingValue}
              onClick={() => onRating(ratingValue)}
            />
            <FaStar
              className="cursor-pointer"
              color={ratingValue <= (hover || rating) ? "#ffc107" : "#e4e5e9"}
              size={24}
              onMouseEnter={() => setHover(ratingValue)}
              onMouseLeave={() => setHover(null)}
            />
          </label>
        );
      })}
    </div>
  );
};

function StoreList() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { token } = useAuth();

  const fetchStores = useCallback(async () => {
    try {
      const res = await axios.get(`http://localhost:8081/stores?search=${searchTerm}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStores(res.data.stores || []);
    } catch (err){
      toast.error("Failed to fetch stores.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token, searchTerm]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
        if (token) {
            fetchStores();
        }
    }, 500); 

    return () => clearTimeout(delayDebounceFn);
  }, [token, searchTerm, fetchStores]);

  const handleRating = async (storeId, rating) => {
    const originalStores = [...stores];
    setStores(currentStores =>
        currentStores.map(store =>
            store.id === storeId ? { ...store, userRating: rating } : store
        )
    );

    try {
      await axios.post("http://localhost:8081/ratings", { store_id: storeId, rating }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Rating submitted successfully!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to submit rating.");
      console.error(err);
      setStores(originalStores);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center items-center mt-16">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-500"></div>
      </div>
    );

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800">Available Stores</h1>
        <input
          type="text"
          placeholder="Search by name or address..."
          className="w-1/3 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      {stores.length === 0 ? (
        <p className="text-center text-gray-500 mt-8">No stores found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stores.map((store) => (
            <div key={store.id} className="bg-white rounded-lg shadow-md p-6 flex flex-col justify-between hover:shadow-xl transition-shadow duration-200">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">{store.name}</h3>
                <p className="text-gray-600 mt-2">{store.address}</p>
                <div className="flex items-center mt-4">
                    <FaStar color="#ffc107" />
                    <span className="ml-2 text-gray-700 font-semibold">
                        {store.overallRating ? parseFloat(store.overallRating).toFixed(1) : 'No ratings yet'}
                    </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                    Your Rating: {store.userRating || 'Not rated'}
                </p>
              </div>
              <div className="mt-4 pt-4 border-t">
                <h4 className="font-semibold text-gray-700 mb-2">Rate this store:</h4>
                <StarRating rating={store.userRating} onRating={(rating) => handleRating(store.id, rating)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default StoreList;
