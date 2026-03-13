const mongoose = require("mongoose");
const HistorySchema = new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
  prompt:String,
  responses:[
    {
      model:String,
      text:String,
      time:Number
    }
  ]
},{timestamps:true});
module.exports = mongoose.model("History",HistorySchema);