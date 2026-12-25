const retrievalForm = document.getElementById('retrievalForm');
const retrievalResults = document.getElementById('retrievalResults');
const retrievalStatus = document.getElementById('retrievalStatus');
const vectorOption = document.createElement('option'); vectorOption.value='vector-db'; vectorOption.textContent='SQLite vector search'; document.getElementById('retrievalMode').append(vectorOption);
retrievalForm.addEventListener('submit', async event => {
    event.preventDefault(); retrievalStatus.textContent = 'Searching…'; retrievalResults.replaceChildren();
    const params = new URLSearchParams({q:document.getElementById('retrievalQuery').value,mode:document.getElementById('retrievalMode').value,topic:document.getElementById('retrievalTopic').value});
    try {
        const response = await fetch(`/api/retrieval?${params}`); const data = await response.json();
        if (!response.ok) throw Error(data.error || 'Search failed.');
        retrievalStatus.textContent = `${data.hits.length} results · cache hits ${data.cache.hits} · ${data.documents} documents${data.drift_status === 'review_required' ? ' · Query distribution changed; review coverage before changing the model.' : ''}`;
        data.hits.forEach(hit => {
            const item = document.createElement('article'); item.className = 'retrieval-hit';
            const title = document.createElement('strong'); title.textContent = `${hit.topic} · ${hit.id}`;
            const body = document.createElement('p'); body.textContent = hit.text;
            const score = document.createElement('small'); score.textContent = `Semantic ${hit.semantic_score} · BM25 ${hit.keyword_score} · Rank ${hit.score} · Domain bonus ${hit.rerank.domain} · Scenario bonus ${hit.rerank.scenario}`;
            item.append(title,body,score); retrievalResults.append(item);
        });
    } catch(error) { retrievalStatus.textContent = error.message; }
});
fetch('/api/retrieval/clusters').then(r => r.json()).then(clusters => {
    const target = document.getElementById('retrievalClusters');
    clusters.forEach(cluster => {const item = document.createElement('div'); item.className = 'advisor-client'; item.textContent = `${cluster.concept} · ${cluster.count} chunks`; target.append(item);});
}).catch(() => {});
