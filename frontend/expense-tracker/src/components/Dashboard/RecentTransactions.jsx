import React from 'react';
import { LuArrowRight, LuReceiptText } from 'react-icons/lu';
import moment from 'moment';
import TransactionInfoCard from '../Cards/TransactionInfoCard';

const RecentTransactions = ({ transactions, onSeeMore }) => {
  const recentTransactions = transactions?.slice(0, 5) || [];

  return (
    <div className="card p-6 transition-all duration-300">

      {/* Header */}
      <div className="flex justify-between items-center gap-3">
        <div>
          <h5
            className="text-lg font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Recent Transactions
          </h5>

          <p
            className="text-xs mt-1"
            style={{ color: 'var(--text-secondary)' }}
          >
            Your latest financial activities
          </p>
        </div>

        <button
          type="button"
          onClick={onSeeMore}
          className="card-btn flex items-center gap-2 hover:scale-105 transition-all duration-200"
        >
          Expenses
          <LuArrowRight className="text-base" />
        </button>
      </div>

      {/* Transactions */}
      <div className="mt-5">
        {recentTransactions.length > 0 ? (
          recentTransactions.map((item) => (
            <TransactionInfoCard
              key={item._id || item.id}
              title={item.type === 'expense' ? item.category : item.source}
              icon={item.icon}
              amount={item.amount}
              date={moment.utc(item.date).utcOffset(330).format('DD MMM, YYYY')}
              type={item.type}
              hideDeleteBtn
            />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-10">
            <LuReceiptText
              className="text-4xl mb-3"
              style={{ color: 'var(--text-secondary)' }}
            />

            <p
              className="text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              No recent transactions
            </p>

            <p
              className="text-xs mt-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              Your transactions will appear here.
            </p>
          </div>
        )}
      </div>

    </div>
  );
};

export default RecentTransactions;
