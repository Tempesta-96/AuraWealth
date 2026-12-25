"""Simulated rebalancing proposals requiring a recorded human decision."""


TARGETS = {'alice': {'Cash': .30, 'Fixed income': .50, 'Equity': .20},
           'ben': {'Cash': .15, 'Fixed income': .25, 'Equity': .50, 'Property': .10}}


def propose_review(username, account):
    targets = TARGETS.get(username)
    if not targets or account['assets'] <= 0: raise ValueError('No simulated target allocation is configured for this account.')
    current = {row['asset_class']: row['value'] for row in account['allocation']}
    rows = []
    for asset_class, weight in targets.items():
        amount = round(account['assets'] * weight, 2)
        rows.append({'asset_class': asset_class, 'current_value': current.get(asset_class, 0), 'target_value': amount,
                     'difference': round(amount-current.get(asset_class, 0), 2), 'target_pct': weight*100})
    return {'currency': 'SGD', 'simulated': True, 'rows': rows, 'assets': account['assets'],
            'reason': 'Compare simulated asset weights to illustrative targets. Human review required; no transactions execute.'}


def decide_review(status, decision, reason):
    if status != 'pending': raise ValueError('This review already has a final decision.')
    if decision not in {'approved', 'rejected'}: raise ValueError('Choose approved or rejected.')
    if not isinstance(reason, str) or not reason.strip() or len(reason) > 1000: raise ValueError('Enter a review reason of 1–1,000 characters.')
    return {'status': decision, 'reason': reason.strip(),
            'outcome': 'Simulation approved for discussion; no trades executed.' if decision == 'approved' else 'Proposal declined; no changes made to the portfolio.'}
