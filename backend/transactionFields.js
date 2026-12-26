function validate(body, field) {
  const label = body?.[field];
  if (typeof label !== 'string' || !label.trim() || label.trim().length > 120)
    throw Error('Enter a name between 1 and 120 characters.');
  const { amount, date } = body;
  if (!['string','number'].includes(typeof amount) ||
      !/^\d{1,12}(\.\d{1,2})?$/.test(String(amount)) || Number(amount) <= 0)
    throw Error('Enter a positive amount with up to two decimal places.');
  if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)
    throw Error('Choose a valid date.');
  return { [field]: label.trim(), amount: Number(amount), date: new Date(date) };
}

module.exports = validate;
