import React from 'react';
import moment from 'moment';
import { LuArrowRight, LuDownload } from 'react-icons/lu';
import { addThousandSeparators, getCategoryIcon } from '../../utils/helper';

const IncomeList = ({ income, onSeeMore, onDownload, hideSeeAll = false }) => {
    const incomeArray = Array.isArray(income?.transactions) ? income.transactions : [];

    const recentIncome = incomeArray;
  const totalIncome = recentIncome.reduce(
        (sum, txn) => sum + (txn.amount || 0), 0
    );

    const showSeeAll = !hideSeeAll && typeof onSeeMore === 'function';

    return (
        <div className="card p-6">
            <div className="flex justify-between items-center mb-6">
                <h5 className="text-lg font-semibold">Income</h5>

                {(showSeeAll || onDownload) && (
                    <div className="flex items-center gap-2">
                        {showSeeAll && (
                            <button className="card-btn text-sm" onClick={onSeeMore}>
                                See All <LuArrowRight className="text-sm" />
                            </button>
                        )}

                        {onDownload && (
                            <button
                                className="card-btn text-sm text-purple-700 border-purple-100 bg-purple-50 hover:bg-purple-100"
                                onClick={onDownload}
                            >
                                <LuDownload className="text-sm" /> Download
                            </button>
                        )}
                    </div>
                )}
            </div>

            <div className="space-y-4 max-h-80 overflow-y-auto">
                {recentIncome.length > 0 ? (
                    recentIncome.slice(0, 4).map(txn => (
                        <div
                            key={txn._id || txn.id}
                            className="flex items-center gap-2 p-1 sm:p-3 rounded-lg transition"
                        >
                            <div
                                className="w-10 h-10 flex items-center justify-center text-xl rounded-full flex-shrink-0"
                                style={{
                                    backgroundColor: 'var(--input-bg)',
                                    color: 'var(--text-primary)'
                                }}
                            >
                                <span>{getCategoryIcon(txn.source, 'income')}</span>
                            </div>

                            <div className="flex-1 min-w-0">
                                <h6
                                    className="text-sm font-medium"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {txn.source || 'Income'}
                                </h6>

                                <p
                                    className="text-xs"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    {moment.utc(txn.date).utcOffset(330).format('DD MMM YYYY')}
                                </p>
                            </div>

                            <div className="text-right flex-shrink-0">
                                <p className="text-sm font-semibold text-green-600">
                                    +₹{addThousandSeparators(txn.amount)}
                                </p>
                            </div>
                        </div>
                    ))
                ) : (
                    <p
                        className="text-center py-8"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        No income found
                    </p>
                )}
            </div>

            {recentIncome.length > 0 && (
                <div
                    className="mt-4 pt-4 border-t"
                    style={{ borderColor: 'var(--border-color)' }}
                >
                    <div className="flex justify-between items-center">
                        <span
                            className="text-sm font-medium"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            Total Income (60d)
                        </span>

                        <span className="text-lg font-bold text-green-600">
                            ₹{addThousandSeparators(totalIncome)}
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default IncomeList;

// export default IncomeList;
