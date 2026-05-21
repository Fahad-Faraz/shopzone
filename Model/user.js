import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  phone: Number,

  role: {
    type: String,
    default: "user"
  },

  isActive: {
    type: Boolean,
    default: true
  }

}, {
  timestamps: true
});

const userModel = mongoose.model("User", userSchema);

export default userModel;