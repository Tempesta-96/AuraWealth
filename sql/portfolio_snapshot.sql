SELECT symbol, asset_class, units, price, ROUND(units * price, 2) AS value
FROM demo_holdings
WHERE username = :username
ORDER BY symbol;
