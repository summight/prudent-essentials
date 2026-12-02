import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

import { products, formatMoney } from './catalog.js';
import { Dashboard } from './dashboard.jsx';

const businessPhone = '2348119772090';
const businessEmail = 'myallessentials@gmail.com';

// Temporary launch mode. Set to false to restore the storefront cart.
const directWhatsAppOrders = true;

function whatsAppOrder(message) {
  return `https://wa.me/${businessPhone}?text=${encodeURIComponent(message)}`;
}

function productOrder(product, quantity, reference) {
  return [
    'Hello Prudent Essentials, I would like to order:',
    `${quantity} × ${product.name} (${product.pack})`,
    `Items total: ${formatMoney(quantity * product.price)}`,
    'Please confirm availability and delivery costs.',
    `Reference: ${reference}`,
  ].join('\n');
}

function recordActivity(event) {
  fetch('/api/activity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
    keepalive: true,
  }).catch(() => {});
}

function OrderLink({ lines, message, email = false, children }) {
  const [reference, setReference] = useState(() => crypto.randomUUID());
  const orderMessage = message(reference);
  const href = email
    ? `mailto:${businessEmail}?subject=Prudent%20Essentials%20order&body=${encodeURIComponent(orderMessage)}`
    : whatsAppOrder(orderMessage);

  return (
    <a className={email ? 'button secondary' : 'button'} href={href}
      target={email ? undefined : '_blank'} rel="noopener noreferrer"
      onClick={() => {
        recordActivity({ type: 'order', id: reference, lines, channel: email ? 'Email' : 'WhatsApp' });
        setTimeout(() => setReference(crypto.randomUUID()), 0);
      }}>
      {children}
    </a>
  );
}

function Store() {
  useEffect(() => {
    const day = new Date().toISOString().slice(0, 10);
    let id = crypto.randomUUID();
    try {
      id = sessionStorage.getItem('prudent-visit-' + day) || id;
      sessionStorage.setItem('prudent-visit-' + day, id);
    } catch {
      // The visit can still be counted when browser storage is unavailable.
    }
    recordActivity({ type: 'visit', id });
  }, []);

  const [quantities, setQuantities] = useState({});
  const [orderQuantities, setOrderQuantities] = useState({});
  const [notice, setNotice] = useState('');
  const [previewProduct, setPreviewProduct] = useState(null);
  const [zoom, setZoom] = useState(100);
  const preview = useRef(null);
  const cart = useRef(null);
  const nutrition = useRef(null);
  const yamDetails = useRef(null);
  const items = products.filter(product => quantities[product.id] > 0);
  const count = items.reduce((sum, product) => sum + quantities[product.id], 0);
  const subtotal = items.reduce((sum, product) => sum + product.price * quantities[product.id], 0);
  const cartLines = items.map(product => ({ productId: product.id, quantity: quantities[product.id] }));
  const order = [
    'Hello Prudent Essentials, I would like to request this order:',
    ...items.map(product => `${quantities[product.id]} × ${product.name} (${product.pack})`),
    `Items subtotal: ${formatMoney(subtotal)}`,
    'Please confirm availability and delivery costs.',
  ].join('\n');

  function openPreview(product) {
    setPreviewProduct(product);
    setZoom(100);
    preview.current.showModal();
  }

  function changeOrderQuantity(product, delta) {
    setOrderQuantities(previous => ({
      ...previous,
      [product.id]: Math.max(1, (previous[product.id] ?? 1) + delta),
    }));
  }

  function changeQuantity(product, delta) {
    setQuantities(previous => ({
      ...previous,
      [product.id]: Math.max(0, (previous[product.id] ?? 0) + delta),
    }));
    setNotice(`${product.name} (${product.pack}) ${delta > 0 ? 'added to' : 'removed from'} your cart.`);
  }

  return (
    <>
      <header>
        <a className="brand" href="#">Prudent Essentials</a>
        <nav aria-label="Main navigation">
          <a href="#shop">Shop</a>
          {!directWhatsAppOrders && <button className="secondary" onClick={() => cart.current.showModal()}>Cart ({count})</button>}
        </nav>
      </header>
      <main>
        <section className="hero">
          <div>
            <h1>Nigerian pantry flours for everyday cooking</h1>
            <p>Whole oat flour and finely milled yam flour for your everyday recipes.</p>
            <a className="button" href="#shop">Shop the range</a>
          </div>
          <img src="/IMG_7361.jpeg" alt="Prudent Essentials oat flour pouch beside a bowl of rolled oats" fetchPriority="high" />
        </section>
        <section id="shop">
          <h2>Shop flours</h2>
          <div className="products">
            {products.map(product => {
              const quantity = orderQuantities[product.id] ?? 1;
              return (
                <article key={product.id}>
                  <button type="button" aria-label={`Preview ${product.name} (${product.pack})`} aria-haspopup="dialog" onClick={() => openPreview(product)} style={{ display: 'block', width: '100%', padding: 0, border: 0, borderRadius: 0, background: 'none', cursor: 'zoom-in' }}>
                    <img src={`/${product.image}`} alt={`Prudent Essentials ${product.name}, ${product.pack}`} loading="lazy" />
                  </button>
                  <div className="details">
                    <h3>{product.name}</h3>
                    <p className="pack">{product.pack}</p>
                    <p>{product.description}</p>
                    <strong>{formatMoney(product.price)}</strong>
                    {directWhatsAppOrders ? (
                      <>
                        <div className="quantity" role="group" aria-label={`Quantity for ${product.name} (${product.pack})`}>
                          <button className="secondary" disabled={quantity === 1} aria-label="Decrease quantity" onClick={() => changeOrderQuantity(product, -1)}>−</button>
                          <output aria-label="Quantity">{quantity}</output>
                          <button className="secondary" aria-label="Increase quantity" onClick={() => changeOrderQuantity(product, 1)}>+</button>
                        </div>
                        <strong aria-live="polite">Total {formatMoney(quantity * product.price)}</strong>
                        <OrderLink lines={[{ productId: product.id, quantity }]}
                          message={reference => productOrder(product, quantity, reference)}>
                          Order on WhatsApp
                        </OrderLink>
                      </>
                    ) : (
                      <button onClick={() => changeQuantity(product, 1)}>Add to cart</button>
                    )}
                    {product.id === 'oat' ? (
                      <button className="secondary" onClick={() => nutrition.current.showModal()}>Oat flour nutrition</button>
                    ) : (
                      <button className="secondary" onClick={() => yamDetails.current.showModal()}>Yam flour details</button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
      <footer>
        <strong>Prudent Essentials</strong>
        <a href={`mailto:${businessEmail}`}>Email us</a>
        <a href={`tel:+${businessPhone}`}>Call us</a>
        <small>We count anonymous store visits and log order enquiries with their items and quantities.</small>
      </footer>
      <p className="sr-only" role="status">{notice}</p>
      <dialog ref={preview} aria-labelledby="photo-heading">
        <form method="dialog" className="close"><button className="secondary" aria-label="Close photo preview">×</button></form>
        <h2 id="photo-heading">Product photo</h2>
        {previewProduct && (
          <>
            <p>{previewProduct.name} ({previewProduct.pack})</p>
            <div className="quantity" role="group" aria-label="Photo zoom">
              <button type="button" className="secondary" disabled={zoom === 100} onClick={() => setZoom(value => Math.max(100, value - 25))}>Zoom out</button>
              <output aria-label="Zoom level">{zoom}%</output>
              <button type="button" className="secondary" disabled={zoom === 300} onClick={() => setZoom(value => Math.min(300, value + 25))}>Zoom in</button>
            </div>
            <div key={previewProduct.id + zoom} tabIndex={0} role="region" aria-label="Scrollable product photo" style={{ overflow: 'auto', marginTop: '1rem', width: 'min(100%, 43dvh)', marginInline: 'auto', maxHeight: '58dvh' }}>
              <img src={`/${previewProduct.image}`} alt={`Prudent Essentials ${previewProduct.name}, ${previewProduct.pack}`} style={{ display: 'block', width: `${zoom}%`, height: 'auto' }} />
            </div>
          </>
        )}
      </dialog>
      <dialog ref={nutrition} aria-labelledby="nutrition-heading">
        <form method="dialog" className="close"><button className="secondary" aria-label="Close nutrition">×</button></form>
        <h2 id="nutrition-heading">Oat flour nutrition</h2>
        <p>Whole oats provide complex carbohydrates, plant protein and soluble fibre, including beta-glucan. They also provide B vitamins and minerals such as magnesium, phosphorus, iron, zinc and manganese.</p>
      </dialog>
      <dialog ref={yamDetails} aria-labelledby="yam-details-heading">
        <form method="dialog" className="close"><button className="secondary" aria-label="Close yam flour details">×</button></form>
        <h2 id="yam-details-heading">Yam flour details</h2>
        <p>Made from pure yam, dried and ground into flour. No preservatives are added.</p>
      </dialog>
      <dialog ref={cart} aria-labelledby="cart-heading">
        <form method="dialog" className="close"><button className="secondary" aria-label="Close cart">×</button></form>
        <h2 id="cart-heading">Your cart</h2>
        {items.length === 0 ? <p>Your cart is empty.</p> : (
          <>
            <ul className="cart-items">
              {items.map(product => (
                <li key={product.id}>
                  <div><strong>{product.name}</strong><br />{product.pack}</div>
                  <div className="quantity">
                    <button aria-label={`Remove one ${product.name} ${product.pack}`} onClick={() => changeQuantity(product, -1)}>−</button>
                    <span>{quantities[product.id]}</span>
                    <button aria-label={`Add one ${product.name} ${product.pack}`} onClick={() => changeQuantity(product, 1)}>+</button>
                  </div>
                </li>
              ))}
            </ul>
            <p><strong>Items subtotal {formatMoney(subtotal)}</strong></p>
            <p>Send your order request for stock and delivery confirmation.</p>
            <div className="actions">
              <OrderLink lines={cartLines} message={reference => `${order}\nReference: ${reference}`}>Order via WhatsApp</OrderLink>
              <OrderLink email lines={cartLines} message={reference => `${order}\nReference: ${reference}`}>Order by email</OrderLink>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}

createRoot(document.getElementById('root')).render(/^\/admin\/?$/.test(location.pathname) ? <Dashboard /> : <Store />);
