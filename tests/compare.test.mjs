import assert from 'node:assert/strict';
import test from 'node:test';
import { compareQuotes } from '../dist/compare.js';
import { createDemoApi } from '../dist/demo.js';

test('compares demo prices and promised dates and aligns scope by requirement ID', async () => {
  const api = createDemoApi(null);
  const [request] = await api.read('list_requests', [0, 12]);
  const [cedar, bright] = request.quotes;
  bright.checks.reverse();
  const result = compareQuotes(request, [cedar.id, bright.id]);
  assert.equal(result.priceDelta, 26000);
  assert.equal(result.deliveryDelta, 1);
  assert.deepEqual(result.requirements[1].checks.map(check => check.decision), ['COVERED', 'EXCLUDED']);
  assert.equal(result.requirements[1].checks[1].excerpt, 'Delivery to the venue is explicitly excluded.');
  const reversed = compareQuotes(request, [bright.id, cedar.id]);
  assert.equal(reversed.priceDelta, -26000);
  assert.equal(reversed.deliveryDelta, -1);
  assert.deepEqual(reversed.quotes.map(quote => quote.id), [bright.id, cedar.id]);
});

test('keeps unknown scope empty for an unreviewed quote and preserves equal prices and dates', async () => {
  const api = createDemoApi(null);
  const [{ id }] = await api.read('list_requests', [0, 12]);
  const [cedar] = (await api.read('get_request', [id])).quotes;
  await api.write('submit_quote', [id, 'Pending supplier', cedar.price_minor, cedar.delivery_on, 'Scope details are pending review.']);
  const request = await api.read('get_request', [id]);
  const pending = request.quotes.at(-1);
  const result = compareQuotes(request, [cedar.id, pending.id]);
  assert.equal(result.priceDelta, 0);
  assert.equal(result.deliveryDelta, 0);
  assert.equal(result.quotes[1].verdict, 'PENDING');
  assert.ok(result.requirements.every(row => row.checks[1] === null));
});

test('requires two distinct quotes from the selected request', async () => {
  const api = createDemoApi(null);
  const [request] = await api.read('list_requests', [0, 12]);
  const [first, second, third] = request.quotes.map(quote => quote.id);
  for (const quoteIds of [[], [first], [first, first], [first, 'other-rfq'], [first, second, third]]) {
    assert.equal(compareQuotes(request, quoteIds), null);
  }
});
