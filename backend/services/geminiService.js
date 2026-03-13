const axios = require("axios");
async function callGemini(prompt){
  const start = Date.now();
  try{
    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {contents:[{parts:[{text:prompt}]}]}
    );

    return {
      model:"Gemini",
      text:res.data.candidates?.[0]?.content?.parts?.[0]?.text || "No response",
      time:Date.now()-start
    };
  }catch{
    return {error:true};
  }
}
module.exports = callGemini;