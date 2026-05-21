import mongoose from "mongoose";

const OrderSchema = new mongoose.Schema({
  items: [
    {
      _id: String,
      title: String,
      price: Number,
      quantity: Number,
      image: String,
    },
  ],
  orderInfo: {
    name: String,
    email: String,
    phone: String,
    Adress: String,
    homeNumber: String,
    city: String,
    postalCode: String,
  },
  shippingFee: Number,
  totalPrice: Number,

  // 🔥 FIXED
  status: {
    type: String,
    default: "pending"
  },

  createdAt: { type: Date, default: Date.now },
});

const Order = mongoose.model("Order", OrderSchema);
export default Order;