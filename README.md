# Chaurasia Electronics

A separate electronics-shop management app. It does not use or change the PG app's database or API.

## Features

- Shop admin setup and sign-in
- Dashboard with daily/monthly sales, low-stock items, and service jobs
- Product catalogue, SKU, price, stock alerts, and warranty duration
- Quick billing with a customer, discount, payment method, stock deduction, and a readable A4 sale invoice
- Recent five sales and purchases on the work pages, with separate searchable, paginated history pages
- Receive-payment screen that creates a UPI QR for an entered amount
- Shop owner profile with editable contact/payment details and authenticated password changes
- Supplier contacts and purchase records that add to stock
- Customer contacts
- Repair and warranty-service job tracking
- Expense log and monthly sales/inventory reports

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB running locally or a MongoDB connection URI

## Run locally

1. Configure the API:

   ```powershell
   cd electronics-shop/backend
   Copy-Item .env.example .env
   ```

   Set `MONGO_URI` and replace `JWT_SECRET` with a random value of at least 32 characters.

2. Start the API in one terminal:

   ```powershell
   cd electronics-shop/backend
   npm install
   npm run dev
   ```

3. Configure and start the frontend in another terminal:

   ```powershell
   cd electronics-shop/frontend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

4. Open `http://localhost:5175`. The first visit lets you create the shop admin account. Later visits show the sign-in form.

The API defaults to port `3001` and the frontend expects it at `http://localhost:3001/api`. Change `FRONTEND_URL` in the API environment if the frontend uses a different origin or port.

## Notes

- Shop records live in the `chaurasia_electronics` MongoDB database by default.
- Sale receipts show the sale amount, discount, payment method, and product warranty details. GST/tax configuration and accounting compliance are not included yet.
- Payment QRs are generated locally and encode a standard UPI payment link. The destination must be a valid UPI ID, or a phone number paired with the UPI handle actually linked to it; a phone number by itself is not a universal UPI address.
- This initial version is intended for one shop admin account.
"# Electronics-Shop-Management-App" 
