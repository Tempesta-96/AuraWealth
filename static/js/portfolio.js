const money = value => new Intl.NumberFormat('en-SG', {style: 'currency', currency: 'SGD', maximumFractionDigits: 0}).format(value);
function setPortfolioBars(target, rows, label, detail, percent) {
    target.replaceChildren();
    if (!rows.length) target.textContent = 'No data for this account.';
    rows.forEach(row => {
        const item = document.createElement('div');
        item.className = 'wealth-bar';
        const heading = document.createElement('div');
        const name = document.createElement('strong'); name.textContent = label(row);
        const value = document.createElement('span'); value.textContent = detail(row);
        heading.append(name, value);
        const progress = document.createElement('progress');
        progress.max = 100; progress.value = Math.max(0, Math.min(100, percent(row) || 0));
        progress.setAttribute('aria-label', label(row));
        item.append(heading, progress); target.append(item);
    });
}
function renderPortfolio(data) {
    document.getElementById('netWorth').textContent = money(data.net_worth);
    document.getElementById('totalAssets').textContent = money(data.assets);
    document.getElementById('totalLiabilities').textContent = money(data.liabilities);
    setPortfolioBars(document.getElementById('allocationList'), data.allocation, r => r.asset_class, r => `${r.weight_pct}%`, r => r.weight_pct);
    setPortfolioBars(document.getElementById('goalList'), data.goals, r => r.name, r => `${money(r.saved)} of ${money(r.target)}`, r => r.progress_pct);
    const body = document.getElementById('holdingsList'); body.replaceChildren();
    data.holdings.forEach(holding => {
        const tr = document.createElement('tr');
        [holding.symbol, holding.asset_class, money(holding.value)].forEach(value => { const td = document.createElement('td'); td.textContent = value; tr.append(td); });
        body.append(tr);
    });
}
async function loadPortfolio() {
    try {
        const response = await fetch('/api/portfolio');
        if (!response.ok) throw new Error('Portfolio unavailable.');
        renderPortfolio(await response.json());
    } catch (error) { document.getElementById('portfolioError').textContent = error.message; }
}
loadPortfolio();
async function loadRisk() {
    const response = await fetch('/api/portfolio/risk');
    if (!response.ok) return;
    const result = await response.json();
    document.getElementById('riskLevel').textContent = result.score === null ? result.level : `${result.level} · ${result.score}/100`;
    const list = document.getElementById('riskReasons'); list.replaceChildren();
    result.reasons.forEach(reason => { const li = document.createElement('li'); li.textContent = reason; list.append(li); });
}
async function loadAdvisor() {
    const target = document.getElementById('advisorClients');
    if (!target) return;
    const response = await fetch('/api/portfolio/advisor/clients');
    if (!response.ok) { target.textContent = 'Advisor data unavailable.'; return; }
    const data = await response.json();
    data.clients.forEach(client => {
        const card = document.createElement('article'); card.className = 'advisor-client';
        const name = document.createElement('h3'); name.textContent = client.username;
        const summary = document.createElement('p'); summary.textContent = `${money(client.net_worth)} net worth · ${client.risk.level} risk (${client.risk.score}/100)`;
        const reasons = document.createElement('ul');
        client.risk.reasons.forEach(reason => {const li = document.createElement('li'); li.textContent = reason; reasons.append(li);});
        card.append(name, summary, reasons); target.append(card);
    });
}
loadRisk().catch(() => {});
loadAdvisor().catch(() => {});
