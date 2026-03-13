const axios = require("axios");
async function callGroq(prompt){
  const start = Date.now();
  try{
    const res = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model:"llama3-8b-8192",
        messages:[{role:"user",content:prompt}]
      },
      {
        headers:{
          Authorization:`Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type":"application/json"
        }
      }
    );
    return {
      model:"Groq",
      text:res.data.choices?.[0]?.message?.content,
      time:Date.now()-start
    };
  }catch{
    return {error:true};
  }
}

module.exports = callGroq;