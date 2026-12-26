const validate = require('../transactionFields');
const xlsx = require('xlsx');
const Income = require('../models/Income');

exports.addIncome = async (req, res) => {
    const userId = req.user._id;

    let values;
    try { values=validate(req.body,'source'); }
    catch(err){return res.status(400).json({message:err.message});}
    const icon = typeof req.body.icon==='string' ? req.body.icon.slice(0,128) : undefined;
    try {
        const newIncome = new Income({userId,icon,...values});
        await newIncome.save();

        res.status(201).json({ message: 'Income source added successfully', income: newIncome });
    } catch (error) {
        console.error('Error adding income:', error.name);
        res.status(500).json({ message: 'Server error' });
    }   
};

exports.getAllIncome = async (req, res) => {
    const userId = req.user._id;

    try {
        const incomes = await Income.find({ userId }).sort({ date: -1 });
        res.status(200).json({ incomes });
    } catch (error) {
        console.error('Error fetching incomes:', error.name);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteIncome = async (req, res) => {
    const { id } = req.params;
    const userId = req.user._id;

    try {
        const income = await Income.findById(id);

        if (!income) {
            return res.status(404).json({ message: 'Income source not found' });
        }

        if (income.userId.toString() !== userId.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete this income' });
        }

        await Income.findByIdAndDelete(id);

        res.status(200).json({ message: 'Income source deleted successfully' });
    } catch (error) {
        console.error('Error deleting income:', error.name);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.downloadIncomeExcel = async (req, res) => {
    const userId = req.user._id;

    try {
        const incomes = await Income.find({ userId }).sort({ date: -1 });

        const workbook = xlsx.utils.book_new();
        const worksheet = xlsx.utils.aoa_to_sheet([
            ['Source','Amount (INR)','Date'],
            ...incomes.map(x=>[x.source,x.amount,new Date(+x.date+19800000).toISOString().slice(0,10)])
        ]);
        worksheet['!cols']=[{wch:incomes.reduce((w,x)=>Math.max(w,x.source.length+4),24)},{wch:21},{wch:18}];
        xlsx.utils.book_append_sheet(workbook, worksheet, 'Income');

        const buffer = xlsx.write(workbook, { bookType: 'xlsx', type: 'buffer' });
        res.setHeader('Content-Disposition', 'attachment; filename=income_report.xlsx');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Length', buffer.length);
        return res.end(buffer);
    } catch (error) {
        console.error('Error downloading income:', error.name);
        res.status(500).json({ message: 'Server error' });
    }
};
