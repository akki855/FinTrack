// import React from 'react';

// const InfoCard = () => {
//   return (
//     <div>
//       InfoCard
//     </div>
//   );
// }

// export default InfoCard;



import React from 'react';

const InfoCard = ({ icon, label, value, color }) => {
  return (
    <div className="bg-white rounded-xl shadow-md p-5 flex items-center gap-4 border border-gray-100">

      <div className={`${color} w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl`}>
        {icon}
      </div>

      <div>
        <p className="text-sm text-gray-500 mb-1">
          {label}
        </p>

        <h3 className="text-xl font-semibold text-gray-900">
          ₹{value}
        </h3>
      </div>

    </div>
  );
};

export default InfoCard;
