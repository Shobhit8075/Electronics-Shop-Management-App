import { useState } from 'react';
import QRCode from 'qrcode';
import { Copy, QrCode } from 'lucide-react';
import Panel from '../components/Panel';
import { Spinner } from '../components/LoadingState';
import { money } from '../utils';

const normalizePhone = (value) => {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return '';
};

const ReceivePayment = ({ user }) => {
  const [amount, setAmount] = useState('');
  const [destinationType, setDestinationType] = useState(user.upiId ? 'upi' : 'phone');
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [upiHandle, setUpiHandle] = useState(user.upiHandle || '');
  const [generated, setGenerated] = useState(null);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const clearGenerated = () => {
    setGenerated(null);
    setError('');
    setCopied(false);
  };

  const createQr = async (event) => {
    event.preventDefault();
    setGenerating(true);
    setError('');
    setGenerated(null);
    setCopied(false);
    try {
      const amountValue = Number(amount);
      if (!Number.isFinite(amountValue) || amountValue <= 0) {
        throw new Error('Enter an amount greater than zero.');
      }

      let payee;
      if (destinationType === 'upi') {
        payee = upiId.trim();
        if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*@[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(payee)) {
          throw new Error('Enter a valid UPI ID, for example name@bank.');
        }
      } else {
        const normalizedPhone = normalizePhone(phone);
        const handle = upiHandle.trim().replace(/^@/, '');
        if (!normalizedPhone) throw new Error('Enter a valid 10-digit Indian mobile number.');
        if (!/^[a-zA-Z0-9][a-zA-Z0-9.-]{1,39}$/.test(handle)) {
          throw new Error('Enter a valid UPI handle, for example ybl or okaxis.');
        }
        payee = `${normalizedPhone}@${handle}`;
      }

      const formattedAmount = amountValue.toFixed(2);
      const query = new URLSearchParams({
        pa: payee,
        pn: 'Chaurasia Electronics',
        am: formattedAmount,
        cu: 'INR',
        tn: 'Payment to Chaurasia Electronics',
      });
      const uri = `upi://pay?${query.toString()}`;
      const dataUrl = await QRCode.toDataURL(uri, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 300,
      });
      setGenerated({ dataUrl, uri, payee, amount: amountValue });
    } catch (generationError) {
      setError(generationError.message || 'Payment QR could not be created.');
    } finally {
      setGenerating(false);
    }
  };

  const copyPaymentLink = async () => {
    try {
      await navigator.clipboard.writeText(generated.uri);
      setCopied(true);
    } catch {
      setError('Could not copy the payment link. You can scan the QR instead.');
    }
  };

  return (
    <div className="payment-layout">
      <Panel title="Create a payment QR" subtitle="Enter the amount and choose where the payment should go">
        <form className="panel-body payment-form" onSubmit={createQr}>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-field">
            <label htmlFor="payment-amount">Amount to receive (₹)</label>
            <input id="payment-amount" type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(event) => { setAmount(event.target.value); clearGenerated(); }} required placeholder="e.g. 1500" />
          </div>
          <fieldset className="destination-options">
            <legend>Send payment to</legend>
            <label className={`radio-option ${destinationType === 'upi' ? 'radio-option-active' : ''}`}>
              <input type="radio" name="destinationType" value="upi" checked={destinationType === 'upi'} onChange={() => { setDestinationType('upi'); clearGenerated(); }} />
              <span><strong>UPI ID</strong><small>Use a UPI ID such as name@bank</small></span>
            </label>
            <label className={`radio-option ${destinationType === 'phone' ? 'radio-option-active' : ''}`}>
              <input type="radio" name="destinationType" value="phone" checked={destinationType === 'phone'} onChange={() => { setDestinationType('phone'); clearGenerated(); }} />
              <span><strong>Phone + UPI handle</strong><small>For example, 98765 43210 + ybl</small></span>
            </label>
          </fieldset>
          {destinationType === 'upi' ? (
            <div className="form-field">
              <label htmlFor="payment-upi-id">Payee UPI ID</label>
              <input id="payment-upi-id" autoComplete="off" value={upiId} onChange={(event) => { setUpiId(event.target.value); clearGenerated(); }} placeholder="name@bank" required />
            </div>
          ) : (
            <div className="field-grid">
              <div className="form-field">
                <label htmlFor="payment-phone">Payee phone number</label>
                <input id="payment-phone" type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); clearGenerated(); }} placeholder="98765 43210" required />
              </div>
              <div className="form-field">
                <label htmlFor="payment-handle">UPI handle</label>
                <div className="input-suffix">
                  <span>@</span>
                  <input id="payment-handle" value={upiHandle} onChange={(event) => { setUpiHandle(event.target.value); clearGenerated(); }} placeholder="ybl" required />
                </div>
              </div>
            </div>
          )}
          <p className="field-hint">Phone payments need the UPI handle linked to that number. A phone number alone may not work in every UPI app.</p>
          <button type="submit" className="button button-primary payment-submit" disabled={generating} aria-busy={generating}>
            {generating ? <><Spinner /> Creating QR...</> : <><QrCode size={16} /> Generate payment QR</>}
          </button>
        </form>
      </Panel>

      <Panel title="Payment QR" subtitle="Customer can scan this using a UPI app">
        <div className="payment-result">
          {generated ? (
            <>
              <img className="payment-qr" src={generated.dataUrl} alt={`UPI payment QR for ${money(generated.amount)}`} />
              <strong className="payment-amount">{money(generated.amount)}</strong>
              <span className="payment-payee">Payment to {generated.payee}</span>
              <a className="button button-primary payment-open-link" href={generated.uri}>Open UPI app</a>
              <button type="button" className="button button-secondary" onClick={copyPaymentLink}>
                <Copy size={15} /> {copied ? 'Copied' : 'Copy payment link'}
              </button>
              <small className="payment-note">Confirm the payee details and amount before sharing this QR.</small>
            </>
          ) : (
            <div className="payment-placeholder">
              <span><QrCode size={30} /></span>
              <strong>Your QR will appear here</strong>
              <small>Enter an amount and payment destination to create it.</small>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
};

export default ReceivePayment;
