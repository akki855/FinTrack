const validate = require('../transactionFields');
const ExcelJS = require('exceljs');
const Expense = require('../models/Expense');

exports.addExpense = async (req, res) => {
    const userId = req.user._id;

    let values;
    try { values=validate(req.body,'category'); }
    catch(err){return res.status(400).json({message:err.message});}
    const icon = typeof req.body.icon==='string' ? req.body.icon.slice(0,128) : undefined;
    try {
        const newExpense = new Expense({userId,icon,...values});
        await newExpense.save();

        res.status(201).json({
            message: 'Expense source added successfully',
            expense: newExpense
        });

    } catch (error) {
        console.error('Error adding expense:', error.name);

        res.status(500).json({
            message: 'Server error'
        });
    }
};

exports.getAllExpense = async (req, res) => {
    const userId = req.user._id;

    try {
        const expenses = await Expense.find({ userId }).sort({ date: -1 });

        res.status(200).json({ expenses });

    } catch (error) {
        console.error('Error fetching expenses:', error.name);

        res.status(500).json({
            message: 'Server error'
        });
    }
};

exports.deleteExpense = async (req, res) => {
    const { id } = req.params;
    const userId = req.user._id;

    try {
        const expense = await Expense.findById(id);

        if (!expense) {
            return res.status(404).json({
                message: 'Expense source not found'
            });
        }

        if (expense.userId.toString() !== userId.toString()) {
            return res.status(403).json({
                message: 'Not authorized to delete this expense'
            });
        }

        await Expense.findByIdAndDelete(id);

        res.status(200).json({
            message: 'Expense category deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting expense:', error.name);

        res.status(500).json({
            message: 'Server error'
        });
    }
};

exports.downloadExpenseExcel = async (req, res) => {
    const userId = req.user._id;

    try {
        const expenses = await Expense.find({ userId }).sort({ date: -1 });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Expenses');

        const longest = expenses.reduce(
            (max, e) => Math.max(max, String(e.category ?? '').length),
            'Category'.length
        );

        worksheet.columns = [
            { header: 'Category', key: 'category', width: Math.max(longest + 5, 25) },
            { header: 'Amount', key: 'amount', width: 15 },
            { header: 'Date', key: 'date', width: 18, style: { numFmt: 'dd-mm-yyyy' } }
        ];

        expenses.forEach((e) => {
            worksheet.addRow({
                category: e.category,
                amount: e.amount,
                date: new Date(e.date)
            });
        });

        worksheet.eachRow((row) => {
            row.eachCell((cell) => {
                cell.alignment = {
                    horizontal: 'center',
                    vertical: 'middle',
                    wrapText: true
                };
            });
        });

        worksheet.getRow(1).font = { bold: true };

        const buffer = await workbook.xlsx.writeBuffer();

        res.setHeader(
            'Content-Disposition',
            'attachment; filename=expense_report.xlsx'
        );
        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );

        return res.send(Buffer.from(buffer));

    } catch (error) {
        console.error('Error downloading expense:', error.name);

        return res.status(500).json({
            message: 'Server error'
        });
    }
};
