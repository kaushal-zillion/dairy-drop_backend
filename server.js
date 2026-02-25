import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import { errorHandler } from "./middlewares/errorMiddleware.js";
import Razorpay from "razorpay";

dotenv.config();
const app = express();
connectDB();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

app.post("/create-order", async (req, res) => {
    try {
        const { amount, currency, receipt } = req.body;

        if (!amount) {
            return res.status(400).json({ error: "Amount is required" });
        }

        const options = {
            amount: amount * 100, 
            currency: currency || "INR",
            receipt: receipt || `receipt_${Date.now()}`,
            payment_capture: 1 
        };

        const order = await razorpay.orders.create(options);
        res.status(200).json(order);

    } catch (err) {
        console.error("Error creating Razorpay order:", err);
        res.status(500).json({ 
            error: err?.error?.description || err.message 
        });
    }
});

app.post("/razorpay-webhook", express.json(), async (req, res) => {
    try {
        const { payment_id } = req.body;
        if (!payment_id) {
            return res.status(400).json({ status: "error", message: "Payment ID required" });
        }

        const payment = await razorpay.payments.fetch(payment_id);

        console.log("Fetched payment details:", payment);

        let customer;
        try {
            customer = await razorpay.customers.create({
                name: payment.notes?.customer_name || payment.name || "Customer",
                email: payment.notes?.customer_email || payment.email,
                contact: payment.contact || "9834252563",   
                fail_existing: 0
            });
            console.log("Customer created:", customer.id);
        } catch (customerError) {
            console.log("Customer exists, fetching...");
            const customers = await razorpay.customers.all({
                email: payment.notes?.customer_email || payment.email
            });
            customer = customers.items[0];
        }

        const invoice = await razorpay.invoices.create({
            type: "invoice",
            customer_id: customer.id,
            receipt: `order_${Date.now()}`,
            line_items: [{
                name: "Order Payment",
                description: payment.order_id ? `Order ID: ${payment.order_id}` : "Website Purchase",
                amount: payment.amount,
                currency: payment.currency,
                quantity: 1,
            }],
            email_notify: 1,
            sms_notify: 1,
            date: Math.floor(Date.now() / 1000),
            description: payment.order_id 
                ? `Payment for order ${payment.order_id}`
                : "Website purchase payment"
        });

        console.log("Invoice created:", invoice.id);

        return res.json({
            status: "success",
            invoice_id: invoice.id,
            receipt: invoice.receipt,
            customer_id: customer.id
        });

    } catch (err) {
        console.error("Invoice creation failed:", err);
        res.status(500).json({
            status: "error",
            message: "Invoice creation failed",
            error: err.error?.description || err.message
        });
    }
});

app.use(errorHandler);

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));