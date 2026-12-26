import React from 'react';
import { addThousandSeparators } from '../../utils/helper';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div
          className="p-3 rounded-lg shadow-lg border"
          style={{
            backgroundColor: 'var(--card-bg)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          <p className="text-sm font-medium">
            {payload[0].name}
          </p>

          <p className="text-sm font-bold text-purple-500">
            ₹{addThousandSeparators(payload[0].value)}
          </p>
        </div>
      );
    }

    return null;
  };

const FinanceOverview = ({ totalBalance, totalIncome, totalExpense }) => {

  const chartData = [
    { name: 'Income', value: totalIncome, color: '#10b981' },
    { name: 'Expense', value: totalExpense, color: '#ef4444' },

  ];

  const filteredData = chartData.filter(
    (item) => Number(item.value) > 0
  );



  const renderCenterContent = () => (
    <g>
      <text
        x="50%"
        y="45%"
        fill="var(--text-secondary)"
        textAnchor="middle"
        fontSize="13"
        fontWeight="500"
      >
        Total Balance
      </text>

      <text
        x="50%"
        y="58%"
        fill="var(--text-primary)"
        textAnchor="middle"
        fontSize="16"
        fontWeight="bold"
      >
        ₹{addThousandSeparators(totalBalance)}
      </text>
    </g>
  );

  return (
    <div className="card p-6 transition-colors duration-300">

      <h5
        className="text-lg font-semibold mb-6"
        style={{ color: 'var(--text-primary)' }}
      >
        Income vs expenses
      </h5>

      {/* Donut Chart */}
      <div className="flex flex-col items-center justify-center">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={filteredData}
              cx="50%"
              cy="50%"
              innerRadius={68}
              outerRadius={95}
              paddingAngle={2}
              dataKey="value"
            >
              {filteredData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                />
              ))}
            </Pie>

            <Tooltip content={<CustomTooltip />} />

            {renderCenterContent()}
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-8 mb-8 flex justify-center gap-8 flex-wrap px-4">
        {filteredData.map((item, index) => (
          <div
            key={index}
            className="flex items-center gap-2"
          >
            <div
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: item.color }}
            />

            <span
              className="text-sm font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              {item.name}:{' '}
              <span
                className="font-bold"
                style={{ color: item.color }}
              >
                ₹{addThousandSeparators(item.value)}
              </span>
            </span>
          </div>
        ))}
      </div>

    </div>
  );
};

export default FinanceOverview;
