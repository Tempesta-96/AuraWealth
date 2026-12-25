// Playwright is installed only by the CI browser verification step.
import {chromium} from 'playwright';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve, extname, dirname} from 'node:path';

const folder=resolve(dirname(fileURLToPath(import.meta.url)),'../static/showcase');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.csv':'text/csv; charset=utf-8'};
const server=createServer(async(req,res)=>{
  const path=resolve(folder, new URL(req.url,'http://localhost').pathname.replace(/^\//,'') || 'index.html');
  if(dirname(path)!==folder || !mime[extname(path)]){res.writeHead(404);res.end();return;}
  try{const content=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]});res.end(content);}catch{res.writeHead(404);res.end();}
});

test('public showcase interaction journey works in a real browser at desktop and mobile widths', async () => {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.getByRole('link',{name:'Explore client demo'}).click();
    await page.locator('#client-title').waitFor({state:'visible'});
    assert.match(await page.locator('#client-metrics').innerText(),/S\$60,000\.00/);
    await page.getByRole('button',{name:'What is my net worth?'}).click();
    assert.match(await page.locator('#demo-chat-log').innerText(),/S\$60,000\.00/);
    await page.locator('#client-sliders input[data-symbol="CASH"]').press('End');
    assert.match(await page.locator('#client-metrics').innerText(),/S\$142,000\.00/);
    assert.match(await page.locator('#client-allocation').innerText(),/S\$100,000\.00/);
    assert.match(await page.locator('#scenario-status').innerText(),/Custom scenario/);
    await page.getByRole('button',{name:'What is my net worth?'}).click();
    assert.match(await page.locator('#demo-chat-log').innerText(),/S\$142,000\.00/);
    assert.match(await page.locator('#demo-trace').innerText(),/Calculated in this browser/);
    await page.getByRole('button',{name:'Reset amounts',exact:true}).click();
    assert.match(await page.locator('#client-metrics').innerText(),/S\$60,000\.00/);
    await page.locator('#profile-select').selectOption('ben');
    await page.waitForURL('**/#client/ben');
    assert.match(await page.locator('#client-metrics').innerText(),/S\$135,000\.00/);
    assert.doesNotMatch(await page.locator('#demo-chat-log').innerText(),/S\$60,000\.00/);
    await page.getByRole('button',{name:'What is my net worth?'}).click();
    assert.match(await page.locator('#demo-chat-log').innerText(),/S\$135,000\.00/);
    await page.getByRole('link',{name:'Advisor demo',exact:true}).click();
    const benCard=page.locator('#advisor-clients .card').filter({hasText:'Ben Lim'});
    await benCard.locator('summary').filter({hasText:'Adjust simulated assets'}).click();
    await benCard.locator('input[data-symbol="GLOBAL-ETF"]').press('End');
    assert.match(await page.locator('#advisor-worth-ben').innerText(),/S\$335,000\.00/);
    assert.match(await page.locator('#advisor-reviews').innerText(),/S\$170,000\.00/);
    await benCard.getByRole('button',{name:'Reset amounts',exact:true}).click();
    assert.match(await page.locator('#advisor-worth-ben').innerText(),/S\$135,000\.00/);
    await page.getByRole('textbox',{name:/Reason for Ben/}).fill('Insufficient evidence');
    await page.getByRole('button',{name:'Reject',exact:true}).click();
    assert.match(await page.locator('#advisor-reviews').innerText(),/rejected/i);
    await page.getByRole('link',{name:'Client demo',exact:true}).click();
    assert.match(await page.locator('#client-review').innerText(),/Insufficient evidence/);
    await page.getByRole('link',{name:'AI playground',exact:true}).click();
    await page.getByRole('button',{name:'RAG search',exact:true}).click();
    await page.locator('#rag-query').selectOption('chinese');
    await page.locator('#rag-mode').selectOption('semantic');
    await page.getByRole('button',{name:'Search',exact:true}).click();
    assert.match(await page.locator('#rag-results').innerText(),/retirement/);
    await page.getByRole('button',{name:'Structured data',exact:true}).click();
    await page.getByRole('button',{name:'Extract and chart'}).click();
    assert.match(await page.locator('#table-results').innerText(),/40 cells · 30 points · 3 series/);
    assert.equal(await page.locator('.chart-bar').count(),30);
    await page.getByRole('button',{name:'Generate 10× rows'}).click();
    assert.match(await page.locator('#synthetic-results').innerText(),/10 → 100/);
    await page.getByRole('button',{name:'AI governance'}).click();
    await page.locator('#guardrail-prompt').selectOption('1');
    await page.getByRole('button',{name:'Check prompt'}).click();
    assert.match(await page.locator('#guardrail-result').innerText(),/Blocked/);
    await page.getByRole('link',{name:'Engineering',exact:true}).click();
    await page.getByRole('button',{name:'Hybrid retrieval'}).click();
    assert.match(await page.locator('#component-details').innerText(),/1,200 chunks/);
    await page.getByRole('button',{name:'Evaluation',exact:true}).click();
    assert.match(await page.locator('#eval-content').innerText(),/79\.17%/);
    await page.getByRole('button',{name:'MCP tool trace'}).click();
    await page.getByRole('button',{name:'Inspect tool call'}).click();
    assert.match(await page.locator('#mcp-content').innerText(),/hello world/);
    await page.setViewportSize({width:390,height:844});
    await page.getByRole('link',{name:'Client demo',exact:true}).click();
    await page.locator('#client-sliders').waitFor({state:'visible'});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
    await page.getByRole('link',{name:'Home',exact:true}).first().click();
    await page.locator('#page-home').waitFor({state:'visible'});
    assert.equal(await page.locator('#page-home').isVisible(),true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
    assert.deepEqual(errors,[]);
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
});
