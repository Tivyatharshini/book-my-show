import React, { useState, useEffect } from 'react';
import { useBookingStore } from '../context/bookingStore';
import { useAuthStore } from '../context/authStore';
import { useNavigate } from 'react-router-dom';

const SEAT_TYPES = {
  available: 'bg-green-500',
  booked: 'bg-gray-400 cursor-not-allowed',
  locked: 'bg-yellow-500',
  selected: 'bg-red-600',
};

export const SeatSelectionPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { bookingData, fetchAvailableSeats, setSeats, availableSeats, loading } =
    useBookingStore();

  const [selectedSeats, setSelectedSeats] = useState([]);
  const [totalPrice, setTotalPrice] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    fetchAvailableSeats();
  }, [bookingData.showId]);

  const handleSeatClick = (seat) => {
    if (seat.status === 'booked' || seat.status === 'locked') {
      return;
    }

    setSelectedSeats((prev) => {
      const isSelected = prev.find((s) => s.seatId === seat.seatId);
      if (isSelected) {
        return prev.filter((s) => s.seatId !== seat.seatId);
      } else {
        return [...prev, seat];
      }
    });

    // Calculate total price
    const newTotal = selectedSeats.reduce((sum, s) => sum + (s.price || 0), 0);
    setTotalPrice(newTotal);
  };

  const handleProceed = () => {
    if (selectedSeats.length === 0) {
      alert('Please select at least one seat');
      return;
    }

    setSeats(selectedSeats.map((s) => s.seatId));
    navigate('/checkout');
  };

  if (loading) {
    return <div className="text-center py-10">Loading seats...</div>;
  }

  // Group seats by row
  const seatsByRow = {};
  availableSeats.forEach((seat) => {
    if (!seatsByRow[seat.row]) {
      seatsByRow[seat.row] = [];
    }
    seatsByRow[seat.row].push(seat);
  });

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="container mx-auto px-4">
        <h1 className="text-3xl font-bold text-center mb-8">Select Your Seats</h1>

        <div className="bg-white rounded-lg shadow-lg p-8 max-w-4xl mx-auto">
          {/* Screen */}
          <div className="text-center mb-8">
            <div className="bg-gray-300 h-4 rounded-full mx-auto w-3/4 mb-4"></div>
            <p className="text-gray-600 font-semibold">SCREEN</p>
          </div>

          {/* Seats Grid */}
          <div className="space-y-4 mb-8">
            {Object.entries(seatsByRow).map(([row, seats]) => (
              <div key={row} className="flex justify-center items-center gap-2">
                <span className="font-bold text-gray-700 w-8">{row}</span>
                <div className="flex gap-1 flex-wrap justify-center">
                  {seats.map((seat) => {
                    const isSelected = selectedSeats.find((s) => s.seatId === seat.seatId);
                    const bgColor = isSelected
                      ? SEAT_TYPES.selected
                      : SEAT_TYPES[seat.status];

                    return (
                      <button
                        key={seat.seatId}
                        onClick={() => handleSeatClick(seat)}
                        disabled={seat.status === 'booked' || seat.status === 'locked'}
                        className={`w-8 h-8 rounded text-xs font-bold text-white transition ${bgColor} hover:opacity-80`}
                        title={`${seat.seatId} - ${seat.seatType} - ₹${seat.price}`}
                      >
                        {seat.seatNumber}
                      </button>
                    );
                  })}
                </div>
                <span className="font-bold text-gray-700 w-8">{row}</span>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex justify-center gap-8 mb-8 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-green-500 rounded"></div>
              <span>Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gray-400 rounded"></div>
              <span>Booked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-yellow-500 rounded"></div>
              <span>Locked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-red-600 rounded"></div>
              <span>Selected</span>
            </div>
          </div>

          {/* Selected Seats Summary */}
          <div className="bg-gray-50 p-4 rounded mb-8">
            <h3 className="font-bold text-lg mb-2">Selected Seats:</h3>
            <p className="text-gray-700 mb-4">
              {selectedSeats.length > 0
                ? selectedSeats.map((s) => s.seatId).join(', ')
                : 'No seats selected'}
            </p>
            <div className="flex justify-between items-center">
              <span className="text-xl font-bold">
                Total: ₹{selectedSeats.reduce((sum, s) => sum + (s.price || 0), 0)}
              </span>
              <button
                onClick={handleProceed}
                disabled={selectedSeats.length === 0}
                className="bg-red-600 text-white px-8 py-3 rounded font-bold hover:bg-red-700 transition disabled:opacity-50"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
