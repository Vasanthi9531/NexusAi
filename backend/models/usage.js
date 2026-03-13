const mongoose = require("mongoose");
const UsageSchema = new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
  totalRequests:{type:Number,default:0}
});
module.exports = mongoose.model("Usage",UsageSchema);