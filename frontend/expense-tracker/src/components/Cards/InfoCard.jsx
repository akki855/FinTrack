import React from 'react';

const InfoCard = ({ icon, label, value, color }) => {
  return (
    <div
      className="rounded-xl shadow-md p-5 flex items-center gap-4 border transition-all duration-300 hover:shadow-lg"
      style={{
        backgroundColor: 'var(--card-bg)',
        borderColor: 'var(--border-color)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Icon */}
      <div
        className={`${color} w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl shrink-0 shadow-sm`}
      >
        {icon}
      </div>

      {/* Card Details */}
      <div className="min-w-0">
        <p
          className="text-sm mb-1"
          style={{ color: 'var(--text-secondary)' }}
        >
          {label}
        </p>

        <h3
          className="text-xl font-semibold break-words"
          style={{ color: 'var(--text-primary)' }}
        >
          ₹{value}
        </h3>
      </div>
    </div>
  );
};

export default InfoCard;
