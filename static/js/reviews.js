const reviewPanel = document.getElementById('reviewPanel');
const reviewList = document.getElementById('reviewList');
const reviewStatus = document.getElementById('reviewStatus');
async function reviewRequest(url, options) {
    const response = await csrfFetch(url, options);
    if (!response.ok) { const data = await response.json().catch(() => ({})); throw Error(data.error || 'Review request failed.'); }
    return response.json();
}
async function renderReviews() {
    const records = await reviewRequest('/api/reviews'); reviewList.replaceChildren();
    if (!records.length) reviewList.textContent = 'No review requests yet.';
    records.forEach(record => {
        const card = document.createElement('article'); card.className = 'advisor-client';
        const title = document.createElement('h3'); title.textContent = `${record.client} · ${record.status}`;
        const list = document.createElement('ul'); record.proposal.rows.forEach(row => {const item = document.createElement('li'); item.textContent = `${row.asset_class}: ${money(row.current_value)} → ${money(row.target_value)}`; list.append(item); });
        card.append(title, list);
        if (record.decision) { const note = document.createElement('p'); note.textContent = `${record.decision.outcome} Reason: ${record.decision.reason}`; card.append(note); }
        if (reviewPanel.dataset.advisor === 'true' && record.status === 'pending') {
            const reason = document.createElement('textarea'); reason.placeholder = 'Enter the human decision reason'; reason.setAttribute('aria-label','Review decision reason'); card.append(reason);
            ['approved','rejected'].forEach(decision => {
                const button = document.createElement('button'); button.textContent = decision === 'approved' ? 'Approve' : 'Reject';
                button.addEventListener('click', async () => {
                    if (!reason.value.trim()) { reviewStatus.textContent = 'A reason is required.'; return; }
                    try { await reviewRequest(`/api/reviews/${record.id}/decision`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({decision,reason:reason.value})}); await renderReviews(); reviewStatus.textContent = 'Decision recorded.'; }
                    catch (error) { reviewStatus.textContent = error.message; }
                }); card.append(button);
            });
        }
        reviewList.append(card);
    });
}
document.getElementById('requestReview')?.addEventListener('click', async () => {
    try { await reviewRequest('/api/reviews',{method:'POST'}); await renderReviews(); reviewStatus.textContent = 'Review pending advisor decision.'; }
    catch(error) { reviewStatus.textContent = error.message; }
});
renderReviews().catch(error => {reviewStatus.textContent = error.message;});
