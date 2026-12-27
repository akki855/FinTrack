const validate = require('../transactionFields');
const XLSX = require('xlsx');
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
        const expenses = await Expense.find({ userId, archive:null, trashed:null }).sort({ date: -1 });

        res.status(200).json({ expenses });

    } catch (error) {
        console.error('Error fetching expenses:', error.name);

        res.status(500).json({
            message: 'Server error'
        });
    }
};

exports.deleteExpense = async(req,res)=>{req.params.kind='expense';return require('../routes/transactionActions').change(req,res);};

exports.downloadExpenseExcel = async (req, res) => {
    const userId = req.user._id;

    try {
        const expenses = await Expense.find({ userId, archive:null, trashed:null }).sort({ date: -1 });

        const workbook = XLSX.utils.book_new();
        const rows = [['Category', 'Amount', 'Date']];
        let width = 25;
        for (const e of expenses) {
            const category = String(e.category ?? '');
            width = Math.max(width, Array.from(category).length + 5);
            const date = new Date(+new Date(e.date) + 19800000).toISOString().slice(0, 10);
            rows.push([category, Number(e.amount), date]);
        }
        const sheet = XLSX.utils.aoa_to_sheet(rows);
        sheet['!cols'] = [{wch:Math.min(width,255)}, {wch:18}, {wch:18}];
        XLSX.utils.book_append_sheet(workbook, sheet, 'Expenses');
        const buffer = XLSX.write(workbook, {type:'buffer', bookType:'xlsx'});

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
