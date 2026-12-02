import React, { useState } from 'react';
import { formatMoney } from './catalog.js';

const today = () => new Date().toISOString().slice(0, 10);
const dateTime = new Intl.DateTimeFormat('en-NG', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC',
});

export function Dashboard() {
  const [day, setDay] = useState(today);
  const [password, setPassword] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function request(options) {
    const response = await fetch(`/api/activity?day=${encodeURIComponent(day)}`, {
      ...options,
      headers: { Authorization: `Bearer ${password}`, 'Content-Type': 'application/json' },
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error || 'The dashboard could not load. Try again.');
    }
    if (response.status !== 204) return response.json();
  }

  async function load(orderId) {
    setBusy(true);
    setError('');
    try {
      if (orderId) {
        await request({ method: 'POST', body: JSON.stringify({ type: 'confirm', id: orderId }) });
      }
      setData(await request());
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  const confirmed = data?.orders.filter(order => order.confirmed) ?? [];
  return (
    <>
      <header><a className="brand" href="/">Prudent Essentials</a></header>
      <main className="dashboard">
        <h1>Store activity</h1>
        <form onSubmit={event => { event.preventDefault(); load(); }}>
          <label>Dashboard password<input type="password" autoComplete="current-password" required
            value={password} disabled={busy} onChange={event => { setPassword(event.target.value); setData(null); }} /></label>
          <label>Date (UTC)<input type="date" required
            value={day} max={today()} disabled={busy} onChange={event => { setDay(event.target.value); setData(null); }} /></label>
          <button disabled={busy}>{busy ? 'Working…' : 'Load activity'}</button>
        </form>
        {error && <p role="alert">{error}</p>}
        {data && (
          <>
            <dl className="activity-totals">
              <div><dt>Visit sessions</dt><dd>{data.visits}</dd></div>
              <div><dt>Order enquiries</dt><dd>{data.orders.length}</dd></div>
              <div><dt>Confirmed orders</dt><dd>{confirmed.length}</dd></div>
              <div><dt>Confirmed items value</dt><dd>{formatMoney(confirmed.reduce((sum, order) => sum + order.total, 0))}</dd></div>
            </dl>
            <h2>Orders and enquiries</h2>
            <p>Match the reference from the customer’s message before confirming an order. Totals cover items only.</p>
            {data.orders.length === 0 && <p>No order enquiries for this date.</p>}
            {data.orders.map(order => (
              <section className="activity-order" key={order.id} aria-label={`Enquiry ${order.id}`}>
                <h3>{order.channel} · {dateTime.format(new Date(order.createdAt))} UTC</h3>
                <p>Reference <code>{order.id}</code></p>
                <div className="activity-table">
                  <table>
                    <thead><tr><th scope="col">Product</th><th scope="col">Quantity</th><th scope="col">Unit price</th><th scope="col">Line total</th></tr></thead>
                    <tbody>{order.lines.map(line => <tr key={line.pack}>
                      <td>{line.product} · {line.pack}</td><td>{line.quantity}</td>
                      <td>{formatMoney(line.unitPrice)}</td><td>{formatMoney(line.total)}</td>
                    </tr>)}</tbody>
                    <tfoot><tr><th scope="row" colSpan={3}>Items total</th><td>{formatMoney(order.total)}</td></tr></tfoot>
                  </table>
                </div>
                <p><strong>{order.confirmed ? 'Confirmed order' : 'Awaiting confirmation'}</strong></p>
                {!order.confirmed && <button disabled={busy} onClick={() => load(order.id)}>Confirm order</button>}
              </section>
            ))}
          </>
        )}
      </main>
    </>
  );
}
