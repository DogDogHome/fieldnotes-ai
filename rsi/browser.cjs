// Serve the public files inside an isolated browser route. Never use live APIs.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const base='https://mryakbuilds.github.io/fieldnotes-ai/'
const root=path.resolve(__dirname,'../public')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 const failures=[]
 try{
 for(const width of [1360,390,320]){
 const page=await browser.newPage({viewport:{width,height:930},reducedMotion:'reduce'})
 page.setDefaultTimeout(6000)
 page.on('pageerror',e=>failures.push(e.message))
 await page.route('**/*',async r=>{
   const url=r.request().url()
   if(!url.startsWith(base)){failures.push('Unexpected request');return r.abort()}
   let rel=new URL(url).pathname.slice('/fieldnotes-ai/'.length)
   if(!rel || rel.endsWith('/'))rel+='index.html'
   const file=path.resolve(root,rel)
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){failures.push('Missing '+rel);return r.abort()}
   return r.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})})
 })
 const check=async()=>assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),width+' '+page.url())
 await page.goto(base)
 await page.waitForSelector('.card')
 assert.equal(await page.locator('.card').count(),6)
 await check()
 await page.click('a[href="./rsi/"]')
 await page.waitForSelector('.steps button')
 await check()
 if(process.env.CAPTURE)await page.screenshot({path:'lab-'+width+'.png'})
 await page.click('#lang')
 await check()
 await page.click('button[data-action=mode][data-value=random]')
 await page.click('button[data-action=split][data-value=transfer]')
 assert.equal(await page.locator('.cases button').count(),8)
 await page.goto(base+'#project-0')
 await page.waitForSelector('dialog textarea')
 assert.equal(await page.locator('dialog .lab .primary').count(),0)
 await page.keyboard.press('Escape')
 await page.click('a[href="./inspection/"]')
 await page.waitForSelector('#total')
 await check()
 await page.goto(base+'scout/')
 await page.waitForSelector('.cite')
 assert.equal(await page.locator('form').isVisible(),false)
 assert.equal(await page.locator('#suggestions a').getAttribute('href'),'https://23.95.192.150/scout/')
 await page.close()
 console.log('Mirror OK',width)
 }
 assert.deepEqual(failures,[])
 }finally{await browser.close()}
})()
