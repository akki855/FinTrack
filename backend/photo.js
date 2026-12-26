function photo(value) {
  if (value === null) return null;
  if (typeof value !== 'string' || value.length > 65000 ||
      !/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/.test(value)) return false;
  const bytes = Buffer.from(value.split(',')[1],'base64');
  if (bytes.length < 100 || bytes.readUInt16BE(0)!==0xffd8 ||
      bytes.readUInt16BE(bytes.length-2)!==0xffd9) return false;
  return value;
}

module.exports=photo;
