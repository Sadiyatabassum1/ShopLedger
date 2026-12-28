'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn, gstRate) {
  return { name, price, qty, hsn, gstRate };
}

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: order 1001 keeps 5% and 12% GST without a coupon',
    order: {
      id: 1001,
      coupon: '',
      items: [
        item('Indrayani Basmati Rice 5kg', 640, 1, '1006', 5),
        item('A2 Gir Cow Ghee 500ml', 450, 1, '0405', 12)
      ]
    },
    expected: { subtotal: 1090, discount: 0, tax: 86, cgst: 43, sgst: 43, total: 1176, gstPercent: [5, 12], lineTax: [32, 54] }
  },
  {
    name: 'order 1002 applies the SAVE10 discount before GST, matching checkout',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [
        item('Indrayani Basmati Rice 5kg', 640, 1, '1006', 5),
        item('Cold-Pressed Sunflower Oil 1L', 190, 2, '1512', 5)
      ]
    },
    expected: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9, gstPercent: [5, 5], lineTax: [28.8, 17.1] }
  },
  {
    name: 'order 1004 applies the SAVE10 maximum discount before GST, matching checkout',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [item('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508', 5)]
    },
    expected: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5, gstPercent: [5], lineTax: [104.5] }
  },
  {
    name: 'CURRENT BEHAVIOUR: order 1008 applies 18% GST with no coupon',
    order: {
      id: 1008,
      coupon: '',
      items: [
        item('Assam CTC Masala Chai 250g', 140, 1, '0902', 18),
        item('Kokum Sherbet Concentrate 750ml', 180, 2, '2106', 18)
      ]
    },
    expected: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, gstPercent: [18, 18], lineTax: [25.2, 64.8] }
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const invoiceFigures = invoice.computeInvoiceFigures(scenario.order);
    const checkoutFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      gstPercent: invoiceFigures.rows.map(row => row.gstPercent),
      lineTax: invoiceFigures.rows.map(row => row.lineTax)
    }, scenario.expected);

    assert.equal(checkoutFigures.subtotal, scenario.order.items.reduce((sum, line) => sum + line.price * line.qty, 0));
    assert.equal(checkoutFigures.lines.length, scenario.order.items.length);
    assert.deepEqual(checkoutFigures.lines.map(line => line.gstPercent), scenario.expected.gstPercent);
  });
}

test('invoice matches checkout GST slabs, capped coupon discount, and totals', () => {
  for (const scenario of cases) {
    const invoiceFigures = invoice.computeInvoiceFigures(scenario.order);
    const checkoutFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      gstPercent: invoiceFigures.rows.map(row => row.gstPercent),
      lineTax: invoiceFigures.rows.map(row => row.lineTax)
    }, {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      cgst: checkoutFigures.cgst,
      sgst: checkoutFigures.sgst,
      total: checkoutFigures.total,
      gstPercent: checkoutFigures.lines.map(line => line.gstPercent),
      lineTax: checkoutFigures.lines.map(line => line.tax)
    }, scenario.name);
  }
});
