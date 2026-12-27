const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const Income = require('../models/Income');
const Expense = require('../models/Expense');

const validate = require('../transactionFields');

async function change(req, res) {
  const { kind, id } = req.params;
  const missing = () => res.status(404).json({message:'Transaction not found. Refresh the page.'});
  if (!['income','expense'].includes(kind) || !/^[a-f0-9]{24}$/i.test(id)) return missing();
  const model = kind === 'income' ? Income : Expense;
  const filter = { _id: id, userId: req.user._id,archive:null,trashed:null };
  if(kind==='expense' && await require('mongoose').model('FinDue').exists({userId:req.user._id,'history.expense':id}))
    return res.status(409).json({message:'Paid dues are protected from edits and deletion.'});
  let values;
  if (req.method === 'PATCH') {
    try { values = validate(req.body, kind === 'income' ? 'source' : 'category'); }
    catch (e) { return res.status(400).json({message:e.message}); }
  }
  try {
    const result = values
      ? await model.findOneAndUpdate(filter, { $set:values,$unset:{stage:1,dueDay:1} }, {new:true,runValidators:true})
      : await model.findOneAndUpdate(filter,{$set:{manual:true,trashed:new Date()},$unset:{stage:1,dueDay:1}});
    if (!result) return missing();
    return res.json({ok:true,item:values ? {_id:result._id, amount:result.amount, date:result.date, source:result.source, category:result.category, icon:result.icon} : null});
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({message:'Check the transaction details.'});
    return res.status(500).json({message:'Could not confirm the change. Refresh before retrying.'});
  }
}
router.patch('/:kind/:id', protect, change);
router.delete('/:kind/:id', protect, change);
module.exports = router;
router.change=change;
