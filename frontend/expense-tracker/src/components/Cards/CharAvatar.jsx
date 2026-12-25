// import React from 'react';

// const CharAvatar = ({ fullName, width = "w-20", height = "h-20", style = "text-xl" }) => {
//   const getInitials = (name) => {
//     if (!name) return "U";
//     return name
//       .split(" ")
//       .map((n) => n[0])
//       .join("")
//       .toUpperCase();
//   };

//   return (
//     <div
//       className={`${width} ${height} bg-slate-400 rounded-full flex items-center justify-center`}
//       style={{
//         display: "flex",
//         alignItems: "center",
//         justifyContent: "center",
//       }}
//     >
//       <p className={`font-bold text-white ${style}`}>{getInitials(fullName)}</p>
//     </div>
//   );
// };

// export default CharAvatar;



import React from 'react';
import { LuUserRound } from 'react-icons/lu';

const CharAvatar = ({
  fullName,
  width = "w-20",
  height = "h-20",
  style = "text-xl"
}) => {
  const getInitials = (name) => {
    if (!name || !name.trim()) return null;

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  };

  const initials = getInitials(fullName);

  return (
    <div
      className={`${width} ${height} rounded-full bg-indigo-100 flex items-center justify-center overflow-hidden`}
    >
      {initials ? (
        <span className={`font-bold text-indigo-700 ${style}`}>
          {initials}
        </span>
      ) : (
        <LuUserRound className="text-indigo-600 text-3xl" />
      )}
    </div>
  );
};

export default CharAvatar;
