import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import bcrypt from 'bcrypt';
import userModel from './Model/user.js';
import connectDB from './Config/db.js';
import productModel from './Model/product.js';
import Banner from './Model/bannerModel.js';
import Order from "./Model/Order.js";
import Stripe from 'stripe';

dotenv.config();

const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

app.use(cors());
app.use(express.json());

connectDB();

const PORT = 5000;

// ✅ Fixed: lowercase to match frontend values after normalization
const allowedStatus = ["pending", "processing", "shipped", "delivered", "cancelled"];

// ======================== AUTH ========================

// Register
app.post("/register", async (req, res) => {
  try {
    let { name, email, password, phone } = req.body;

    email = email.toLowerCase();

    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists, please login" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new userModel({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "user",
    });

    await newUser.save();

    res.json({ message: "Registration successful!" });

  } catch (error) {
    console.log("REGISTER ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Login
// Login route mein admin ka response fix karo:
// Pehle tha: user: { name: "Admin", email: "admin55@gmail.com", role: "admin" }
// Ab yeh add karo — token bhi do aur _id bhi

app.post("/login", async (req, res) => {
  try {
    let { email, password } = req.body;
    email = email.toLowerCase();

    // Admin login
    if (email === "admin55@gmail.com" && password === "admin123") {
      return res.json({
        message: "Admin login successful!",
        token: "admin-token-123", // ✅ token add kiya
        role: "admin",
        user: {
          _id: "admin_static_id", // ✅ _id add kiya
          name: "Admin",
          email: "admin55@gmail.com",
          role: "admin",
        },
      });
    }

    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Email or password incorrect!" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Your account is blocked by admin" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Email or password incorrect!" });
    }

    res.json({
      message: "User login successful!",
      token: "user-token-" + user._id, // ✅ token add kiya
      role: "user",
      user,
    });

  } catch (error) {
    console.log("LOGIN ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});
// ======================== PRODUCTS ========================

app.get("/getAllProducts", async (req, res) => {
  try {
    const product = await productModel.find();
    res.json({ data: product });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Failed to fetch products" });
  }
});

app.post("/createProducts", async (req, res) => {
  try {
    await productModel.create(req.body);
    res.send("Product created successfully!");
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Failed to create product" });
  }
});

app.put("/updateProduct/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updatedProduct = await productModel.findByIdAndUpdate(id, req.body, { new: true });

    if (!updatedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Product updated successfully", data: updatedProduct });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Product update failed" });
  }
});

app.delete("/deleteProduct/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const deletedProduct = await productModel.findByIdAndDelete(id);

    if (!deletedProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Product delete failed" });
  }
});

// ======================== BANNERS ========================

app.post("/createBanner", async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ message: "Image URL required" });
    }

    const newBanner = await Banner.create({ image });
    res.status(200).json({ success: true, data: newBanner });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error creating banner" });
  }
});

app.get("/getBanner", async (req, res) => {
  try {
    const banners = await Banner.find();
    res.status(200).json({ success: true, data: banners });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error fetching banners" });
  }
});

app.put("/updateBanner/:id", async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ message: "Image URL required" });
    }

    const updated = await Banner.findByIdAndUpdate(req.params.id, { image }, { new: true });
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error updating banner" });
  }
});

app.delete("/deleteBanner/:id", async (req, res) => {
  try {
    await Banner.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Banner deleted" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error deleting banner" });
  }
});

// ======================== USERS ========================

app.get("/getAllUsers", async (req, res) => {
  try {
    const email = req.query.email;
    const role = req.query.role;

    // ✅ Fixed: was (!email == "admin55@gmail.com") — operator precedence bug
    if (email !== "admin55@gmail.com" || role !== "admin") {
      return res.status(403).json({ message: "Access denied: Admin only" });
    }

    const users = await userModel.find({});
    res.json({ success: true, data: users });

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

app.delete("/deleteUser/:id", async (req, res) => {
  try {
    const { email, role } = req.query;

    if (email !== "admin55@gmail.com" || role !== "admin") {
      return res.status(403).json({ success: false, message: "Access denied: Admin only" });
    }

    const deletedUser = await userModel.findByIdAndDelete(req.params.id);

    if (!deletedUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({ success: true, message: "User deleted successfully" });

  } catch (error) {
    console.log("DELETE USER ERROR:", error);
    res.status(500).json({ success: false, message: "Failed to delete user" });
  }
});

// Toggle user active/inactive
app.put("/toggleUser/:id", async (req, res) => {
  try {
    const { email, role } = req.query;

    // ✅ Fixed: hardcoded admin has no DB record so we check by email+role from query
    // For DB users, fall back to userid header
    let isAdmin = false;

    if (email === "admin55@gmail.com" && role === "admin") {
      isAdmin = true;
    } else {
      const userId = req.headers["userid"];
      const admin = await userModel.findById(userId);
      if (admin && admin.role === "admin") {
        isAdmin = true;
      }
    }

    if (!isAdmin) {
      return res.status(403).json({ success: false, message: "Access denied: Admin only" });
    }

    const user = await userModel.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({ success: true, message: "User status updated", data: user });

  } catch (error) {
    console.log("TOGGLE USER ERROR:", error);
    res.status(500).json({ success: false, message: "Failed to toggle user" });
  }
});

// ======================== STRIPE ========================

// Single product checkout
app.post("/create-checkout-session", async (req, res) => {
  try {
    const { productId, orderInfo } = req.body;

    const product = await productModel.findById(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // ✅ Fixed: use checkout.sessions.create (not paymentLinks)
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: product.title,
            },
            unit_amount: Math.round(Number(product.price) * 100),
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: "http://localhost:3000/success",
      cancel_url: "http://localhost:3000/cancel",
    });

    // Save order
    const newOrder = new Order({
      items: [
        {
          _id: product._id,
          title: product.title,
          price: product.price,
          image: product.image,
          quantity: 1,
        },
      ],
      orderInfo: orderInfo || {},
      shippingFee: 0,
      totalPrice: product.price,
      status: "pending",
    });

    await newOrder.save();

    res.json({ url: session.url });

  } catch (error) {
    console.log("STRIPE ERROR:", error);
    res.status(500).json({ message: error.message });
  }
});

// Cart checkout
app.post("/create-checkout-session-cart", async (req, res) => {
  try {
    const { cartItems, orderInfo } = req.body;

    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const line_items = [];
    const orderItems = [];
    let totalPrice = 0;

    for (const item of cartItems) {
      const product = await productModel.findById(item.productId || item._id);
      if (!product) continue;

      const qty = item.quantity || 1;

      line_items.push({
        price_data: {
          currency: "usd",
          product_data: { name: product.title },
          unit_amount: Math.round(Number(product.price) * 100),
        },
        quantity: qty,
      });

      orderItems.push({
        _id: product._id,
        title: product.title,
        price: product.price,
        image: product.image,
        quantity: qty,
      });

      totalPrice += product.price * qty;
    }

    // ✅ Fixed: use checkout.sessions.create
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items,
      mode: "payment",
      success_url: "http://localhost:3000/success",
      cancel_url: "http://localhost:3000/cancel",
    });

    // ✅ Fixed: now saves order for cart checkout too
    const newOrder = new Order({
      items: orderItems,
      orderInfo: orderInfo || {},
      shippingFee: 0,
      totalPrice,
      status: "pending",
    });

    await newOrder.save();

    res.json({ url: session.url });

  } catch (error) {
    console.log("CART STRIPE ERROR:", error);
    res.status(500).json({ message: error.message });
  }
});

// ======================== ORDERS ========================

app.get("/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

app.post("/orders", async (req, res) => {
  try {
    const { items, orderInfo, shippingFee, totalPrice } = req.body;

    const newOrder = new Order({ items, orderInfo, shippingFee, totalPrice });
    await newOrder.save();

    res.status(201).json({ message: "Order placed successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Failed to create order" });
  }
});

app.put("/updateOrderStatus/:id", async (req, res) => {
  try {
    const { id } = req.params;
    // ✅ Normalize to lowercase so "Pending", "Shipped" etc all work
    const status = req.body.status?.toLowerCase();

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    order.status = status;
    await order.save();

    res.json({ success: true, message: "Order status updated successfully", data: order });

  } catch (error) {
    console.log("ORDER STATUS ERROR:", error);
    res.status(500).json({ success: false, message: "Failed to update order status" });
  }
});

// ======================== START ========================

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});