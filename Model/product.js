import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  title: String,
  description: String,
  price: Number,
  category: String,
  stock: Number,
  image: String,
}, {
  timestamps: true
});

const productModel = mongoose.model("Product", productSchema);

export default productModel;