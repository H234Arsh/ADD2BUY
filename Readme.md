# 🛍️ Add2Bag Mega Store

A modern, full-featured e-commerce web application built with Vanilla JavaScript, HTML5, CSS3, and Firebase. It features a stunning glassmorphic UI, dynamic light/dark modes, a highly interactive customer storefront, and a powerful administrative dashboard.

## Comprehensive Key Features

### Customer Storefront (`catalog.html`)
* **Premium UI/UX:** Glassmorphism design, 3D hover zoom animations on products, and an animated flowing gradient background.
* **Dynamic Theme Engine:** Seamless Light/Dark mode toggle that persists across sessions.
* **Product Discovery & Filtering:** * Real-time search bar.
  * Quick category dropdown filtering.
  * Advanced Modal Filters (Filter by Minimum Price, Maximum Price, and specific Brand).
  * Paginated product grid (30 items per page) for optimal performance.
* **Dynamic Stock Indicators:** Bold, real-time stock alerts that automatically turn stark Red for low stock (< 15) and Green for healthy stock.
* **Quick View System:** Detailed modal for products showing features, dynamic star ratings, brand names, and calculated discount percentages.
* **Interactive Shopping Cart:** Add/remove items, inline quantity adjustments (+/- buttons), and real-time total calculation.
* **Advanced Checkout System:** * Mandatory 5-field Delivery Address validation (Flat, Street, Landmark, Pincode, Phone).
  * Multiple payment simulations (Credit/Debit Card, UPI, Cash on Delivery, and Store Credit).
  * Real-time validation against the user's available Store Credit limit.
* **Automated PDF Invoices:** Bypasses browser rendering quirks to auto-generate and download a beautifully formatted, A4 PDF Tax Invoice (including the full delivery address) upon successful checkout.
* **My Account Dashboard:**
  * **Profile Management:** View and update Name, Age, Phone Number, and Default Delivery Address directly to the database.
  * **Order History:** View past orders, dates, and totals.
  * **Returns Hub:** Initiate returns with dropdown reasons and detailed text descriptions.
  * **Account Deletion:** A secure "Danger Zone" option allowing users to permanently delete their Firebase account.

### Admin Dashboard (`admin.html`)
* **Unified UI:** Matches the storefront's premium glassmorphic aesthetic and includes its own independent Light/Dark mode toggle.
* **Advanced Inventory Management:** Full CRUD operations (Add, Edit, Deactivate, Delete). Supports Categories, Titles, Brands, Descriptions, Pricing, Stock Quantities, and Image URLs.
* **Smart Analytics Engine:** * Generate reports bounded by specific Date Ranges.
  * Real-time Total Revenue tracking.
  * Payment Mode splits (Cash/Bank vs. Store Credit).
  * Category-wise sales revenue breakdowns.
* **Performance Tracking:** Automatically calculates and ranks the Top 10 and Bottom 10 selling items by exact quantity sold, complete with Brand and Category tracking.
* **Top Customers:** Ranks customers by total orders and lifetime money spent.
* **Interactive Inventory Alerts:** Side-by-side tables flagging Low Stock (< 15) and High Stock (> 100) items, featuring *in-table category dropdowns* to instantly filter alerts without reloading the page.
* **Customer Management:** View registered users and directly update their Store Credit limits on the fly.
* **Returns Management:** Track and process active refund/return requests from customers.

### Authentication (`index.html`)
* **Secure Login/Signup:** Handled via Google Firebase Authentication.
* **Role-Based Access Control (RBAC):** Automatically routes `admin@add2bag.com` to the Admin Panel and all other users to the Storefront.
* **Simulated OTP:** A 6-digit dummy OTP verification screen for enhanced UI realism and flow.
* **Password Recovery:** Integrated Firebase password reset email flow.

## Tech Stack
* **Frontend:** HTML5, Vanilla JavaScript (ES6 Modules), Custom CSS3 (CSS Variables, Flexbox, CSS Grid).
* **Backend / Database:** [Firebase Firestore](https://firebase.google.com/products/firestore) (NoSQL Database).
* **Authentication:** [Firebase Auth](https://firebase.google.com/products/auth).
* **Libraries:** [html2pdf.js](https://ekoopmans.github.io/html2pdf.js/) (Client-side PDF generation with CORS handling and scroll-bug bypass).

## How to Run Locally

Because this project uses modern ES6 JavaScript Modules (`<script type="module">`) to connect to Firebase, you **cannot** simply double-click the `index.html` file. It must be run on a local development server.

### Option 1: Using VS Code (Recommended)
1. Download and install [Visual Studio Code](https://code.visualstudio.com/).
2. Install the **Live Server** extension by Ritwick Dey.
3. Open the project folder in VS Code.
4. Open `index.html`.
5. Click **"Go Live"** in the bottom-right corner of the VS Code window.

### Option 2: Using Python (No VS Code required)
1. Ensure [Python](https://www.python.org/downloads/) is installed on your computer.
2. Open your command prompt (Terminal / CMD) and navigate to the project folder.
3. Run the following command:
   ```bash
   python -m http.server 8000

### Products (Inventory & Categories):
https://firestore.googleapis.com/v1/projects/onlineshopapp-d505c/databases/(default)/documents/products

### Users (Customers & Credit Limits):
https://firestore.googleapis.com/v1/projects/onlineshopapp-d505c/databases/(default)/documents/users

### Orders (Sales & Bills):
https://firestore.googleapis.com/v1/projects/onlineshopapp-d505c/databases/(default)/documents/orders

### Returns (Refund Requests):
https://firestore.googleapis.com/v1/projects/onlineshopapp-d505c/databases/(default)/documents/returns
