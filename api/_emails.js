import { Resend } from 'resend';

// Initialize only if we have a key
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'GearHeadz Sales <ventas@gearheadzmotorsports.com>';

// Text typed in the admin panel goes into email HTML: escape it.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function sendConfirmationEmail(order) {
  if (!resend) {
    console.warn('[Emails] RESEND_API_KEY not configured. Skipping confirmation email.');
    return;
  }
  
  if (!order.customer?.email) {
    console.warn('[Emails] No customer email provided for order', order.id);
    return;
  }

  const itemsHtml = order.items.map(i => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eaeaea;">
        <strong>${i.name}</strong><br/>
        <small style="color: #666;">Size: ${i.size} | Qty: ${i.qty}</small>
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eaeaea; text-align: right;">
        $${(Number(i.price) * Number(i.qty || 1)).toFixed(2)}
      </td>
    </tr>
  `).join('');

  const summaryRow = (label, amount, color = '#333') => `
    <tr>
      <td style="padding: 4px 10px; text-align: right; color: #666;">${label}</td>
      <td style="padding: 4px 10px; text-align: right; color: ${color};">${amount}</td>
    </tr>`;
  const breakdownHtml = order.subtotal != null
    ? summaryRow('Subtotal', `$${Number(order.subtotal).toFixed(2)}`)
      + (order.discount > 0 ? summaryRow('Holiday Sale (10% off)', `−$${Number(order.discount).toFixed(2)}`, '#16a34a') : '')
      + summaryRow('Shipping', `$${Number(order.shippingCost || 0).toFixed(2)}`)
    : '';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h1 style="margin: 0; font-size: 28px; font-style: italic; text-transform: uppercase; color: #111; letter-spacing: 2px;">GEAR<span style="color: #E8001C;">HEADZ</span></h1>
      </div>
      <h2>Thank you for your purchase, ${order.customer.name.split(' ')[0]}!</h2>
      <p>Your order <strong>${order.orderNum}</strong> has been confirmed and we are preparing it.</p>
      
      <table style="width: 100%; border-collapse: collapse; margin-top: 20px; margin-bottom: 20px;">
        ${itemsHtml}
        ${breakdownHtml}
        <tr>
          <td style="padding: 10px; text-align: right;"><strong>Total:</strong></td>
          <td style="padding: 10px; text-align: right; color: #E8001C;"><strong>$${Number(order.total).toFixed(2)}</strong></td>
        </tr>
      </table>

      <h3 style="margin-top: 30px;">Shipping Details</h3>
      <p style="background: #f9f9f9; padding: 15px; border-radius: 4px; color: #333;">
        <strong>${order.shipping?.name || order.customer.name}</strong><br/>
        ${order.shipping?.address?.line1 || ''} ${order.shipping?.address?.line2 || ''}<br/>
        ${order.shipping?.address?.city || ''}, ${order.shipping?.address?.state || ''} ${order.shipping?.address?.postal_code || ''}
      </p>

      <p>We will send you another email as soon as your order ships with the tracking number.</p>
      
      <div style="margin-top: 40px; padding: 20px; background: #f9f9f9; border-radius: 6px; text-align: center; color: #333;">
        <p style="margin: 0; font-weight: bold; font-size: 14px;">Questions about your order?</p>
        <p style="margin: 10px 0 0 0; font-size: 14px;">
          <a href="mailto:2gearheadzmotorsports@gmail.com" style="color: #E8001C; text-decoration: none;">2gearheadzmotorsports@gmail.com</a><br/>
          <a href="https://wa.me/19088846483" style="display: inline-block; margin-top: 15px; background: #25D366; color: white; padding: 10px 20px; text-decoration: none; border-radius: 50px; font-weight: bold; font-size: 14px;">Contact us on WhatsApp</a>
        </p>
      </div>

      <p style="color: #999; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px;">This is an automated email, please do not reply to this address.</p>
    </div>
  `;

  try {
    const data = await resend.emails.send({
      from: FROM_EMAIL,
      to: order.customer.email,
      subject: `Order Confirmed ${order.orderNum} - GearHeadz`,
      html
    });
    console.log('[Emails] Confirmation sent:', data);
    return data;
  } catch (error) {
    console.error('[Emails] Failed to send confirmation:', error);
  }
}

export async function sendShippingEmail(orderId, trackingNumber, trackingCarrier, customerEmail, customerName, shippingNotes) {
  if (!resend) {
    console.warn('[Emails] RESEND_API_KEY not configured. Skipping shipping email.');
    return;
  }

  if (!customerEmail) {
    console.warn('[Emails] No customer email provided for shipping notification.');
    return;
  }

  const carrierLower = (trackingCarrier || '').toLowerCase();
  let trackingLink = '#';
  if (carrierLower.includes('ups')) trackingLink = `https://www.ups.com/track?tracknum=${trackingNumber}`;
  else if (carrierLower.includes('usps')) trackingLink = `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`;
  else if (carrierLower.includes('fedex')) trackingLink = `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`;

  orderId = esc(orderId); customerName = esc(customerName);
  trackingCarrier = esc(trackingCarrier); shippingNotes = esc(shippingNotes);
  const trackingRaw = String(trackingNumber || '').replace(/\s+/g, '');
  trackingNumber = esc(trackingNumber);
  if (trackingLink !== '#') trackingLink = trackingLink.replace(/=[^=]*$/, '=' + encodeURIComponent(trackingRaw));

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 20px;">
        <h1 style="margin: 0; font-size: 28px; font-style: italic; text-transform: uppercase; color: #111; letter-spacing: 2px;">GEAR<span style="color: #E8001C;">HEADZ</span></h1>
      </div>
      <h2>Good news${customerName ? ', ' + customerName.split(' ')[0] : ''}!</h2>
      <p>Your order <strong>${orderId}</strong> is on its way to you.</p>
      
      <div style="background: #111; color: #fff; padding: 25px; border-radius: 6px; margin: 25px 0; border: 1px solid #333;">
        <p style="margin: 0; color: #aaa; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Shipping Carrier</p>
        <p style="margin: 5px 0 20px 0; font-size: 20px; font-weight: bold; font-style: italic;">${trackingCarrier || 'Standard Shipping'}</p>
        
        <p style="margin: 0; color: #aaa; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Tracking Number</p>
        <p style="margin: 5px 0 20px 0; font-size: 20px; font-weight: bold; letter-spacing: 1px;">${trackingNumber || 'N/A'}</p>
        
        ${trackingNumber ? `
          <a href="${trackingLink}" style="display: inline-block; background: #E8001C; color: white; padding: 12px 24px; text-decoration: none; border-radius: 3px; font-weight: bold; margin-top: 10px; font-size: 14px;">
            TRACK PACKAGE
          </a>
        ` : ''}
      </div>

      ${shippingNotes ? `
        <div style="background: #f9f9f9; padding: 15px; border-radius: 4px; border-left: 4px solid #E8001C; margin-bottom: 25px; color: #333;">
          <p style="margin: 0; font-style: italic;"><strong>Note from GearHeadz:</strong> ${shippingNotes}</p>
        </div>
      ` : ''}

      <p style="font-size: 16px; font-style: italic; margin-top: 30px;">Thank you for supporting the culture. We hope you enjoy it! 🏁</p>

      <div style="margin-top: 40px; padding: 20px; background: #f9f9f9; border-radius: 6px; text-align: center; color: #333;">
        <p style="margin: 0; font-weight: bold; font-size: 14px;">Questions about your order?</p>
        <p style="margin: 10px 0 0 0; font-size: 14px;">
          <a href="mailto:2gearheadzmotorsports@gmail.com" style="color: #E8001C; text-decoration: none;">2gearheadzmotorsports@gmail.com</a><br/>
          <a href="https://wa.me/19088846483" style="display: inline-block; margin-top: 15px; background: #25D366; color: white; padding: 10px 20px; text-decoration: none; border-radius: 50px; font-weight: bold; font-size: 14px;">Contact us on WhatsApp</a>
        </p>
      </div>

      <p style="color: #999; font-size: 12px; margin-top: 40px; border-top: 1px solid #eee; padding-top: 20px;">This is an automated email, please do not reply to this address.</p>
    </div>
  `;

  try {
    const data = await resend.emails.send({
      from: FROM_EMAIL,
      to: customerEmail,
      subject: `Your order ${orderId} has been shipped - GearHeadz`,
      html
    });
    console.log('[Emails] Shipping email sent:', data);
    return data;
  } catch (error) {
    console.error('[Emails] Failed to send shipping email:', error);
  }
}

export async function sendMerchantNotificationEmail(order) {
  if (!resend) {
    console.warn('[Emails] RESEND_API_KEY not configured. Skipping merchant email.');
    return;
  }
  
  const itemsHtml = order.items.map(i => `<li>${i.qty}x ${i.name} (Size: ${i.size}) - $${(Number(i.price) * Number(i.qty || 1)).toFixed(2)}</li>`).join('');
  const html = `
    <div style="font-family: Arial, sans-serif;">
      <h2 style="color: #E8001C;">New Order Received! 🏁</h2>
      <p><strong>Order #:</strong> ${order.orderNum}</p>
      <p><strong>Customer:</strong> ${order.customer.name} (${order.customer.email})</p>
      <p><strong>Total:</strong> $${Number(order.total).toFixed(2)}${order.discount > 0 ? ` <span style="color:#16a34a;">(includes −$${Number(order.discount).toFixed(2)} holiday discount)</span>` : ''}</p>
      <h3>Items:</h3>
      <ul>${itemsHtml}</ul>
      <h3>Shipping Address:</h3>
      <p>
        ${order.shipping?.name || order.customer.name}<br/>
        ${order.shipping?.address?.line1 || ''} ${order.shipping?.address?.line2 || ''}<br/>
        ${order.shipping?.address?.city || ''}, ${order.shipping?.address?.state || ''} ${order.shipping?.address?.postal_code || ''}
      </p>
      <p><a href="https://www.gearheadzmotorsports.com/admin" style="display:inline-block; background: #E8001C; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; margin-top: 20px;">View in Admin Panel</a></p>
    </div>
  `;
  
  try {
    const data = await resend.emails.send({
      from: FROM_EMAIL,
      to: '2gearheadzmotorsports@gmail.com', // To the merchant
      subject: `🚨 NEW SALE: Order ${order.orderNum} - $${Number(order.total).toFixed(2)}`,
      html
    });
    console.log('[Emails] Merchant notification sent:', data);
    return data;
  } catch (error) {
    console.error('[Emails] Failed to send merchant notification:', error);
  }
}
