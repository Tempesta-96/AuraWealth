const marketToggle = document.getElementById('marketToggle');
const marketStatus = document.getElementById('marketStatus');
const marketQuotes = document.getElementById('marketQuotes');
let marketSource = null;
function renderMarket(data) {
    marketQuotes.replaceChildren();
    Object.entries(data.prices).forEach(([symbol, price]) => {
        const card = document.createElement('div'), label = document.createElement('p'), value = document.createElement('strong');
        label.textContent = symbol; value.textContent = `S$${price.toFixed(2)}`; card.append(label, value); marketQuotes.append(card);
    });
    marketStatus.textContent = `Simulated · ${marketSource ? 'Live' : 'Snapshot'} · ${new Date(data.as_of).toLocaleTimeString()}`;
}
fetch('/api/portfolio/market').then(r => { if (!r.ok) throw Error('Unavailable'); return r.json(); }).then(renderMarket).catch(() => { marketStatus.textContent = 'Market snapshot unavailable'; });
marketToggle.addEventListener('click', () => {
    if (marketSource) { marketSource.close(); marketSource = null; marketToggle.textContent = 'Start live feed'; marketStatus.textContent = 'Simulated feed paused'; return; }
    marketSource = new EventSource('/api/portfolio/market/stream');
    marketToggle.textContent = 'Pause feed';
    marketSource.onmessage = event => renderMarket(JSON.parse(event.data));
    marketSource.onerror = () => { marketStatus.textContent = 'Reconnecting to simulated feed…'; };
});
window.addEventListener('pagehide', () => marketSource?.close());
