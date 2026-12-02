const DAY = 24 * 60 * 60 * 1000;

export function compareQuotes(request, quoteIds) {
  if (quoteIds.length !== 2 || quoteIds[0] === quoteIds[1]) return null;
  const quotes = quoteIds.map(id => request.quotes.find(quote => quote.id === id));
  if (quotes.some(quote => !quote)) return null;

  const [first, second] = quotes;
  return {
    quotes,
    priceDelta: first.price_minor - second.price_minor,
    deliveryDelta: (Date.parse(first.delivery_on) - Date.parse(second.delivery_on)) / DAY,
    requirements: request.requirements.map((requirement, index) => ({
      requirement,
      checks: quotes.map(quote => quote.checks.find(check => check.id === index + 1) ?? null),
    })),
  };
}
