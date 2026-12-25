
import React from 'react';
import { LuTrendingDown, LuTrendingUp, LuTrash2 } from 'react-icons/lu';

const TransactionInfoCard = ({
    title,
    icon,
    date,
    amount,
    type,
    hideDeleteBtn,
    onDelete
}) => {
    const isExpense = type === 'expense';

    return (
        <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-xl">
                    {icon || (isExpense ? <LuTrendingDown /> : <LuTrendingUp />)}
                </div>

                <div>
                    <h6 className="text-sm font-medium text-gray-800">
                        {title}
                    </h6>
                    <p className="text-xs text-gray-500">
                        {date}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <span className={`font-semibold text-sm ${isExpense ? 'text-red-500' : 'text-green-600'}`}>
                    {isExpense ? '-' : '+'} ₹{Number(amount || 0).toLocaleString('en-IN')}
                </span>

                {!hideDeleteBtn && (
                    <button
                        onClick={onDelete}
                        className="text-gray-400 hover:text-red-500"
                        title="Delete transaction"
                    >
                        <LuTrash2 />
                    </button>
                )}
            </div>
        </div>
    );
};

export default TransactionInfoCard;
