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
        <div
            className="flex items-center justify-between flex-wrap gap-2 py-3 border-b transition-colors duration-300"
            style={{ borderColor: 'var(--border-color)' }}
        >
            <div className="flex min-w-0 items-center gap-3">
                <div
                    className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xl"
                    style={{
                        backgroundColor: 'var(--input-bg)',
                        color: 'var(--text-primary)'
                    }}
                >
                    {icon || (isExpense ? <LuTrendingDown /> : <LuTrendingUp />)}
                </div>

                <div>
                    <h6
                        className="text-sm font-medium"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        {title}
                    </h6>

                    <p
                        className="text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        {date}
                    </p>
                </div>
            </div>

            <div className="flex min-w-0 items-center gap-3">
                <span className={`font-semibold text-sm ${isExpense ? 'text-red-500' : 'text-green-600'}`}>
                    {isExpense ? '-' : '+'} ₹{Number(amount || 0).toLocaleString('en-IN')}
                </span>

                {!hideDeleteBtn && (
                    <button
                        onClick={onDelete}
                        className="text-gray-400 hover:text-red-500 transition-colors"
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
