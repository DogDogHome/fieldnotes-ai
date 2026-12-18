const {chromium}=require('playwright-core')
;(async()=>{
const server=require('http').createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^[\w.-]+$/.test(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({'mjs':'text/javascript','html':'text/html','svg':'image/svg+xml','css':'text/css','json':'application/json'})[file.split('.').pop()]||'text/plain')
 require('fs').readFile('public/'+file,(err,data)=>{if(err)res.writeHead(404);res.end(data)})
})
if(!process.argv[2])server.listen(8397,'127.0.0.1')
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
try{
for(const width of [1380,390]){
 const page=await browser.newPage({viewport:{width,height:950},reducedMotion:'reduce'})
 page.on('pageerror',console.error)
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await page.goto(process.argv[2]||'http://127.0.0.1:8397/',{waitUntil:'networkidle',timeout:20000})
 await page.screenshot({path:width+'.png'})
 page.setDefaultTimeout(3000)
 console.log(width,await page.title(),await page.evaluate(()=>document.body.scrollWidth))
 for(let i=0;i<4;i++){
  await page.locator('.card').nth(i).click()
  await page.waitForSelector('dialog #out')
  if(i===0)await page.locator('#out button').last().click()
  if(i===2)await page.locator('.controls button').last().click()
  if(i===3)await page.locator('.controls button').first().click()
  console.log(i,(await page.locator('#out').innerText()).slice(-65))
  await page.keyboard.press('Escape')
 }
 await page.locator('.row').first().click()
 await page.waitForSelector('dialog h3')
 await page.locator('#close').click()
 await page.locator('#lang').click()
 await page.locator('.filters button').last().click()
 console.log(await page.title(),await page.locator('.card').count())
}
}finally{await browser.close();server.close()}
})()
