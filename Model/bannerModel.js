import mongoose from "mongoose";

const bannersSchema = new mongoose.Schema({
  image: {
    type: String,
    required: true,
  },

  title: String,
  link: String,

}, {
  timestamps: true
});

const Banner = mongoose.model("Banner", bannersSchema);

export default Banner;