import React from 'react';
import { LuArrowRight, LuDownload } from 'react-icons/lu';
import moment from 'moment';
import { getCategoryIcon, addThousandSeparators } from '../../utils/helper';

const ExpensesList = ({ expenses, onSeeMore, onDownload, hideSeeAll = false }) => {
  const expensesArray = Array.isArray(expenses) ? expenses : [];

  const recentExpenses = expensesArray;
  const totalExpenses = recentExpenses.reduce(
    (sum, expense) => sum + (expense.amount || 0),
    0
  );

  const showSeeAll = !hideSeeAll && typeof onSeeMore === 'function';

  return (
    <div className="card p-6">
      <div className="flex justify-between items-center mb-6">
        <h5 className="text-lg font-semibold">Expenses</h5>

        {(showSeeAll || onDownload) && (
          <div className="flex items-center gap-2">
            {showSeeAll && (
              <button className="card-btn text-sm" onClick={onSeeMore}>
                See All <LuArrowRight className="text-sm" />
              </button>
            )}

            {onDownload && (
              <button
                className="card-btn text-sm"
                style={{
                  color: '#a78bfa',
                  borderColor: 'var(--border-color)',
                }}
                onClick={onDownload}
              >
                <LuDownload className="text-sm" /> Download
              </button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-4 max-h-80 overflow-y-auto">
        {recentExpenses.length > 0 ? (
          recentExpenses.slice(0, 4).map((expense) => (
            <div
              key={expense._id || expense.id}
              className="flex items-center gap-2 p-1 sm:p-3 hover:opacity-80 rounded-lg transition"
            >
              <div
                className="w-10 h-10 flex items-center justify-center text-xl rounded-full flex-shrink-0"
                style={{ backgroundColor: 'var(--input-bg)' }}
              >
                <span>{getCategoryIcon(expense.category, 'expense')}</span>
              </div>

              <div className="flex-1 min-w-0">
                <h6
                  className="text-sm font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {expense.category}
                </h6>

                <p
                  className="text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {moment.utc(expense.date).utcOffset(330).format('DD MMM YYYY')}
                </p>
              </div>

              <div className="text-right flex-shrink-0">
                <p className="text-sm font-semibold text-red-500">
                  -₹{addThousandSeparators(expense.amount)}
                </p>
              </div>
            </div>
          ))
        ) : (
          <p
            className="text-center py-8"
            style={{ color: 'var(--text-secondary)' }}
          >
            No expenses found
          </p>
        )}
      </div>

      {recentExpenses.length > 0 && (
        <div
          className="mt-4 pt-4 border-t"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div className="flex justify-between items-center">
            <span
              className="text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Expenses (30 days)
            </span>

            <span className="text-lg font-bold text-red-500">
              ₹{addThousandSeparators(totalExpenses)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpensesList;
