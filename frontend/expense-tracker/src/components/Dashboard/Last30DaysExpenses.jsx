const EMPTY = [];
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import moment from 'moment';

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="theme-card p-2 rounded-lg shadow-lg border border-gray-200">
          <p className="text-xs theme-muted">{payload[0].payload.date}</p>
          <p className="text-sm font-bold theme-text">₹{Number(payload[0].value).toLocaleString('en-IN')}</p>
        </div>
      );
    }
    return null;
  };

const Last30DaysExpenses = ({ expenses }) => {

  const expensesArray = Array.isArray(expenses) ? expenses : EMPTY;

  const chartData = useMemo(() => {
    const last30Days = {};
    const today = moment.utc().utcOffset(330).endOf("day");

    for (let i = 29; i >= 0; i--) {
      const date = today.clone().subtract(i, 'days');
      const dayKey = date.format('DD MMM');
      last30Days[dayKey] = 0;
    }

    expensesArray.forEach((expense) => {
      if (expense.type === 'expense' || !expense.type) { // Include if type is 'expense' or undefined
        const expenseDate = moment.utc(expense.date).utcOffset(330);
        if (expenseDate.isBetween(today.clone().subtract(30, 'days'), today, null, '[]')) {
          const dayKey = expenseDate.format('DD MMM');
          if (Object.hasOwn(last30Days,dayKey)) {
            last30Days[dayKey] += expense.amount;
          }
        }
      }
    });

    const dailyData = Object.entries(last30Days).map(([date, amount]) => ({ date, amount }));

    return dailyData;
  }, [expensesArray]);



  return (
    <div className="card p-6">
      <h5 className="text-lg font-semibold mb-6">Expenses · Last 30 days</h5>

      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12, fill: 'var(--text-secondary)' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis tickFormatter={v => "₹"+v.toLocaleString("en-IN")} 
            tick={{ fontSize: 12, fill: 'var(--text-secondary)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar 
            dataKey="amount" 
            fill="#a855f7" 
            radius={[8, 8, 0, 0]}
            barSize={40}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default Last30DaysExpenses;
