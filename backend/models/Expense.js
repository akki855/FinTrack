const mongoose = require('mongoose');

const ExpensesSchema = new mongoose.Schema({
    archive:String, keep:Boolean, manual:Boolean, trashed:Date, stage:Number, dueDay:Number,
    userId: {type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true},
    icon: { type: String },
    category: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: Date, required: true },
}, { timestamps: true });

ExpensesSchema.index({userId:1,archive:1},{unique:true,partialFilterExpression:{archive:{$type:"string"}}});
ExpensesSchema.index({userId:1,createdAt:1});
module.exports = mongoose.model('Expense', ExpensesSchema);
