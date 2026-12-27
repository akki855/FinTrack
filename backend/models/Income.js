const mongoose = require('mongoose');

const incomeSchema = new mongoose.Schema({
    archive:String, keep:Boolean, manual:Boolean, trashed:Date, stage:Number, dueDay:Number,
    userId: {type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true},
    icon: { type: String },
    source: { type: String, required: true },
    amount: { type: Number, required: true },
    date: { type: Date, required: true },
    
}, { timestamps: true });

incomeSchema.index({userId:1,archive:1},{unique:true,partialFilterExpression:{archive:{$type:"string"}}});
incomeSchema.index({userId:1,createdAt:1});
module.exports = mongoose.model('Income', incomeSchema);