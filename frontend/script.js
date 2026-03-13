const API="http://localhost:5000/api";

function register(){
 fetch(API+"/register",{
  method:"POST",
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify({
    name:rname.value,
    email:remail.value,
    password:rpass.value
  })
 });
}

async function login(){
 const res=await fetch(API+"/login",{
  method:"POST",
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify({
    email:lemail.value,
    password:lpass.value
  })
 });
 const data=await res.json();
 localStorage.setItem("token",data.token);
 window.location="dashboard.html";
}

async function sendPrompt(){
 const res=await fetch(API+"/prompt",{
  method:"POST",
  headers:{
    "Content-Type":"application/json",
    "Authorization":localStorage.getItem("token")
  },
  body:JSON.stringify({prompt:prompt.value})
 });

 const data=await res.json();
 results.innerHTML="";

 data.forEach(r=>{
   results.innerHTML+=`
     <div style="border:1px solid #ccc;padding:10px;margin:10px;">
       <h3>${r.model} (${r.time} ms)</h3>
       <p>${r.text}</p>
     </div>
   `;
 });
}

function startVoice(){
 const recognition=new webkitSpeechRecognition();
 recognition.start();
 recognition.onresult=(e)=>{
  prompt.value=e.results[0][0].transcript;
 };
}